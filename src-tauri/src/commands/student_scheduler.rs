use crate::graphql::client::GraphQLClient;
use crate::supabase::client::SupabaseClient;
use crate::supabase::types::*;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug)]
pub struct CreateStudentTransactionRequest {
    pub subject_code: String,
    pub subject_name: String,
    pub class_codes: Vec<String>,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: String,
    pub created_by_initial: String,
}

#[tauri::command]
pub async fn create_student_transaction(
    request: CreateStudentTransactionRequest,
) -> Result<StudentAllocationResult, String> {
    let graphql_client = GraphQLClient::new();
    let supabase_client = SupabaseClient::new();

    let mut all_students = Vec::new();
    for class_code in &request.class_codes {
        let students = graphql_client
            .get_students_by_class_and_subject(&class_code, &request.subject_code)
            .await?;
        all_students.extend(students);
    }

    all_students.sort();
    all_students.dedup();

    let room = graphql_client.get_room_by_number(&request.room_number).await?;
    let room_capacity = room.room_capacity;

    let room_clash = check_room_availability(
        &supabase_client,
        &request.room_number,
        &request.exam_date,
        &request.start_time,
        &request.end_time,
    )
    .await?;

    if room_clash {
        return Err("Room is already booked for this time slot".to_string());
    }

    let exam_date = chrono::NaiveDate::parse_from_str(&request.exam_date, "%Y-%m-%d")
        .map_err(|_| "Invalid date format")?;
    let today = chrono::Local::now().naive_local().date();
    
    if exam_date < today {
        return Err("Exam date must be in the future".to_string());
    }

    let mut successful = Vec::new();
    let mut failed = Vec::new();
    let mut seat_counter = 1;

    for nim in &all_students {
        if successful.len() >= room_capacity as usize {
            let user = graphql_client.get_user_by_nim(nim).await?;
            let name = user.map(|u| u.name).unwrap_or_else(|| nim.clone());
            
            failed.push(StudentFailedAllocation {
                nim: nim.clone(),
                name,
                reason: "Room capacity exceeded".to_string(),
            });
            continue;
        }

        let already_assigned = check_student_subject_assignment(
            &supabase_client,
            nim,
            &request.subject_code,
        )
        .await?;

        if already_assigned {
            let user = graphql_client.get_user_by_nim(nim).await?;
            let name = user.map(|u| u.name).unwrap_or_else(|| nim.clone());
            
            failed.push(StudentFailedAllocation {
                nim: nim.clone(),
                name,
                reason: "Already assigned to this subject".to_string(),
            });
            continue;
        }

        let has_clash = check_student_schedule_clash(
            &supabase_client,
            nim,
            &request.exam_date,
            &request.start_time,
            &request.end_time,
        )
        .await?;

        if has_clash {
            let user = graphql_client.get_user_by_nim(nim).await?;
            let name = user.map(|u| u.name).unwrap_or_else(|| nim.clone());
            
            failed.push(StudentFailedAllocation {
                nim: nim.clone(),
                name,
                reason: "Schedule clash with another exam".to_string(),
            });
            continue;
        }

        let user = graphql_client.get_user_by_nim(nim).await?;
        let name = user.map(|u| u.name).unwrap_or_else(|| nim.clone());
        
        let seat = format!("A{}", seat_counter);
        seat_counter += 1;

        successful.push(StudentAllocation {
            nim: nim.clone(),
            name,
            seat_number: seat,
        });
    }

    Ok(StudentAllocationResult {
        successful,
        failed,
    })
}

#[tauri::command]
pub async fn confirm_student_transaction(
    request: CreateStudentTransactionRequest,
    allocations: Vec<StudentAllocation>,
) -> Result<i64, String> {
    let supabase_client = SupabaseClient::new();

    let transaction_data = TransactionInsert {
        subject_code: request.subject_code.clone(),
        subject_name: request.subject_name,
        class_codes: request.class_codes,
        exam_date: request.exam_date.clone(),
        start_time: request.start_time.clone(),
        end_time: request.end_time.clone(),
        room_number: request.room_number,
        campus: request.campus,
        status: "scheduled".to_string(),
        created_by_initial: request.created_by_initial,
    };

    supabase_client
        .insert("transactions", &transaction_data)
        .await?;

    let transactions: Vec<Transaction> = supabase_client
        .get(
            "transactions",
            Some(&format!(
                "subject_code=eq.{}&exam_date=eq.{}&order=created_at.desc&limit=1",
                request.subject_code, request.exam_date
            )),
        )
        .await?;

    let transaction_id = transactions
        .first()
        .and_then(|t| t.id)
        .ok_or("Failed to retrieve transaction ID")?;

    for allocation in &allocations {
        let student_tx = StudentTransactionInsert {
            transaction_id,
            nim: allocation.nim.clone(),
            name: allocation.name.clone(),
            seat_number: allocation.seat_number.clone(),
            status: "assigned".to_string(),
        };

        supabase_client
            .insert("student_transactions", &student_tx)
            .await?;

        let schedule_data = serde_json::json!({
            "nim": allocation.nim,
            "transaction_id": transaction_id,
            "exam_date": request.exam_date,
            "start_time": request.start_time,
            "end_time": request.end_time,
            "subject_code": request.subject_code,
        });

        supabase_client
            .insert("student_schedules", &schedule_data)
            .await?;
    }

    Ok(transaction_id)
}

async fn check_room_availability(
    client: &SupabaseClient,
    room_number: &str,
    exam_date: &str,
    start_time: &str,
    end_time: &str,
) -> Result<bool, String> {
    let filter = format!(
        "room_number=eq.{}&exam_date=eq.{}",
        room_number, exam_date
    );

    let transactions: Vec<Transaction> = client.get("transactions", Some(&filter)).await?;

    for tx in transactions {
        if times_overlap(&tx.start_time, &tx.end_time, start_time, end_time) {
            return Ok(true);
        }
    }

    Ok(false)
}

async fn check_student_subject_assignment(
    client: &SupabaseClient,
    nim: &str,
    subject_code: &str,
) -> Result<bool, String> {
    let filter = format!("nim=eq.{}&subject_code=eq.{}", nim, subject_code);

    let schedules: Vec<serde_json::Value> =
        client.get("student_schedules", Some(&filter)).await?;

    Ok(!schedules.is_empty())
}

async fn check_student_schedule_clash(
    client: &SupabaseClient,
    nim: &str,
    exam_date: &str,
    start_time: &str,
    end_time: &str,
) -> Result<bool, String> {
    let filter = format!("nim=eq.{}&exam_date=eq.{}", nim, exam_date);

    let schedules: Vec<serde_json::Value> =
        client.get("student_schedules", Some(&filter)).await?;

    for schedule in schedules {
        let existing_start = schedule["start_time"].as_str().unwrap_or("");
        let existing_end = schedule["end_time"].as_str().unwrap_or("");

        if times_overlap(existing_start, existing_end, start_time, end_time) {
            return Ok(true);
        }
    }

    Ok(false)
}

fn times_overlap(start1: &str, end1: &str, start2: &str, end2: &str) -> bool {
    start1 < end2 && start2 < end1
}
