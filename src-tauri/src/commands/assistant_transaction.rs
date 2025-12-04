use crate::supabase::client::SupabaseClient;
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Write;
use chrono::{Local, NaiveTime};

#[derive(Debug, Serialize, Deserialize)]
pub struct AssistantTransactionDetail {
    pub id: i64,
    pub subject_code: String,
    pub subject_name: String,
    pub assigned_class: String,
    pub room: String,
    pub date: String,
    pub start_time: String,
    pub end_time: String,
    pub student_count: i64,
    pub assistant_count: i64,
    pub case_file_url: Option<String>,
    pub is_verified: bool,
    pub notes: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct StudentDetail {
    pub id: i64,
    pub nim: String,
    pub name: String,
    pub seat_number: String,
    pub is_finalized: bool,
    pub answer_file_path: Option<String>,
    pub time_extension: i32,
}

#[tauri::command]
pub async fn get_assistant_transaction_detail(transaction_id: i64) -> Result<AssistantTransactionDetail, String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", transaction_id);
    let transactions = supabase_client.get::<serde_json::Value>("transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get transaction: {}", e))?;
    
    if transactions.is_empty() {
        return Err("Transaction not found".to_string());
    }
    
    let transaction = &transactions[0];
    
    let student_query = format!("transaction_id=eq.{}", transaction_id);
    let students = supabase_client.get::<serde_json::Value>("student_transactions", Some(&student_query)).await
        .map_err(|e| format!("Failed to get students: {}", e))?;
    let student_count = students.len() as i64;
    
    let assistant_query = format!("transaction_id=eq.{}", transaction_id);
    let assistants = supabase_client.get::<serde_json::Value>("assistant_schedules", Some(&assistant_query)).await
        .map_err(|e| format!("Failed to get assistants: {}", e))?;
    let assistant_count = assistants.len() as i64;
    
    Ok(AssistantTransactionDetail {
        id: transaction["id"].as_i64().unwrap_or(0),
        subject_code: transaction["subject_code"].as_str().unwrap_or("").to_string(),
        subject_name: transaction["subject_name"].as_str().unwrap_or("").to_string(),
        assigned_class: transaction["assigned_class"].as_str().unwrap_or("").to_string(),
        room: format!("{} - {}", 
            transaction["campus"].as_str().unwrap_or(""),
            transaction["room_number"].as_str().unwrap_or("")
        ),
        date: transaction["exam_date"].as_str().unwrap_or("").to_string(),
        start_time: transaction["start_time"].as_str().unwrap_or("").to_string(),
        end_time: transaction["end_time"].as_str().unwrap_or("").to_string(),
        student_count,
        assistant_count,
        case_file_url: transaction["case_file_url"].as_str().map(|s| s.to_string()),
        is_verified: transaction["is_verified"].as_bool().unwrap_or(false),
        notes: transaction["notes"].as_str().map(|s| s.to_string()),
    })
}

#[tauri::command]
pub async fn check_transaction_ongoing(transaction_id: i64) -> Result<bool, String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", transaction_id);
    let transactions = supabase_client.get::<serde_json::Value>("transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get transaction: {}", e))?;
    
    if transactions.is_empty() {
        return Err("Transaction not found".to_string());
    }
    
    let transaction = &transactions[0];
    let exam_date = transaction["exam_date"].as_str().unwrap_or("");
    let start_time = transaction["start_time"].as_str().unwrap_or("");
    let end_time = transaction["end_time"].as_str().unwrap_or("");
    
    let now = Local::now();
    let current_date = now.format("%Y-%m-%d").to_string();
    let current_time = now.format("%H:%M:%S").to_string();
    
    if current_date == exam_date {
        if let (Ok(start), Ok(end), Ok(current)) = (
            NaiveTime::parse_from_str(start_time, "%H:%M:%S"),
            NaiveTime::parse_from_str(end_time, "%H:%M:%S"),
            NaiveTime::parse_from_str(&current_time, "%H:%M:%S")
        ) {
            return Ok(current >= start && current <= end);
        }
    }
    
    Ok(false)
}

#[tauri::command]
pub async fn get_students_in_transaction(transaction_id: i64) -> Result<Vec<StudentDetail>, String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("transaction_id=eq.{}", transaction_id);
    let students = supabase_client.get::<serde_json::Value>("student_transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get students: {}", e))?;
    
    let mut result = Vec::new();
    for student in students {
        result.push(StudentDetail {
            id: student["id"].as_i64().unwrap_or(0),
            nim: student["nim"].as_str().unwrap_or("").to_string(),
            name: student["name"].as_str().unwrap_or("").to_string(),
            seat_number: student["seat_number"].as_str().unwrap_or("").to_string(),
            is_finalized: student["is_finalized"].as_bool().unwrap_or(false),
            answer_file_path: student["answer_file_path"].as_str().map(|s| s.to_string()),
            time_extension: student["time_extension"].as_i64().unwrap_or(0) as i32,
        });
    }
    
    Ok(result)
}

#[tauri::command]
pub async fn change_student_seat(
    transaction_id: i64,
    student_id: i64,
    nim: String,
    name: String,
    old_seat: String,
    new_seat: String,
    reason: String
) -> Result<(), String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("transaction_id=eq.{}&seat_number=eq.{}", transaction_id, new_seat);
    let existing = supabase_client.get::<serde_json::Value>("student_transactions", Some(&query)).await
        .map_err(|e| format!("Failed to check seat: {}", e))?;
    
    if !existing.is_empty() {
        return Err("Seat is already taken".to_string());
    }
    
    let update_data = serde_json::json!({
        "seat_number": new_seat
    });
    
    let update_filter = format!("id=eq.{}", student_id);
    supabase_client.update("student_transactions", &update_filter, &update_data).await
        .map_err(|e| format!("Failed to update seat: {}", e))?;
    
    let note = format!(
        "[{}] Seat Change - NIM: {}, Name: {}, Previous Seat: {}, New Seat: {}, Reason: {}",
        Local::now().format("%Y-%m-%d %H:%M:%S"),
        nim, name, old_seat, new_seat, reason
    );
    
    add_note_to_transaction(transaction_id, &note).await?;
    
    Ok(())
}

#[tauri::command]
pub async fn add_time_extension_student(
    transaction_id: i64,
    student_id: i64,
    nim: String,
    minutes: i32,
    reason: String
) -> Result<(), String> {
    if minutes > 20 {
        return Err("Time extension cannot exceed 20 minutes".to_string());
    }
    
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", student_id);
    let students = supabase_client.get::<serde_json::Value>("student_transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get student: {}", e))?;
    
    if students.is_empty() {
        return Err("Student not found".to_string());
    }
    
    let current_extension = students[0]["time_extension"].as_i64().unwrap_or(0) as i32;
    let new_extension = current_extension + minutes;
    
    let update_data = serde_json::json!({
        "time_extension": new_extension
    });
    
    let update_filter = format!("id=eq.{}", student_id);
    supabase_client.update("student_transactions", &update_filter, &update_data).await
        .map_err(|e| format!("Failed to update time extension: {}", e))?;
    
    let note = format!(
        "[{}] Time Extension - NIM: {}, Duration: {} minutes, Reason: {}",
        Local::now().format("%Y-%m-%d %H:%M:%S"),
        nim, minutes, reason
    );
    
    add_note_to_transaction(transaction_id, &note).await?;
    
    Ok(())
}

#[tauri::command]
pub async fn add_time_extension_class(
    transaction_id: i64,
    minutes: i32,
    reason: String
) -> Result<(), String> {
    if minutes > 20 {
        return Err("Time extension cannot exceed 20 minutes".to_string());
    }
    
    let supabase_client = SupabaseClient::new();
    
    let query = format!("transaction_id=eq.{}", transaction_id);
    let students = supabase_client.get::<serde_json::Value>("student_transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get students: {}", e))?;
    
    for student in students {
        let student_id = student["id"].as_i64().unwrap_or(0);
        let current_extension = student["time_extension"].as_i64().unwrap_or(0) as i32;
        let new_extension = current_extension + minutes;
        
        let update_data = serde_json::json!({
            "time_extension": new_extension
        });
        
        let update_filter = format!("id=eq.{}", student_id);
        supabase_client.update("student_transactions", &update_filter, &update_data).await
            .map_err(|e| format!("Failed to update time extension: {}", e))?;
    }
    
    let note = format!(
        "[{}] Class Time Extension - Duration: {} minutes, Reason: {}",
        Local::now().format("%Y-%m-%d %H:%M:%S"),
        minutes, reason
    );
    
    add_note_to_transaction(transaction_id, &note).await?;
    
    Ok(())
}

#[tauri::command]
pub async fn mark_student_cheating(
    transaction_id: i64,
    student_nim: String,
    student_name: String,
    description: String,
    images: Vec<Vec<u8>>
) -> Result<(), String> {
    let supabase_client = SupabaseClient::new();
    
    let temp_dir = std::env::temp_dir();
    let images_dir = temp_dir.join("sr_exam_offenses").join(format!("{}_{}", transaction_id, student_nim));
    fs::create_dir_all(&images_dir)
        .map_err(|e| format!("Failed to create directory: {}", e))?;
    
    let mut image_paths = Vec::new();
    for (i, image_data) in images.iter().enumerate() {
        let file_path = images_dir.join(format!("evidence_{}.jpg", i + 1));
        let mut file = fs::File::create(&file_path)
            .map_err(|e| format!("Failed to create image file: {}", e))?;
        file.write_all(image_data)
            .map_err(|e| format!("Failed to write image: {}", e))?;
        image_paths.push(file_path.to_string_lossy().to_string());
    }
    
    let report_data = serde_json::json!({
        "transaction_id": transaction_id,
        "student_nim": student_nim,
        "student_name": student_name,
        "offense_type": "Cheating",
        "description": description,
        "evidence_paths": image_paths.join(";"),
        "created_at": Local::now().format("%Y-%m-%d %H:%M:%S").to_string()
    });
    
    supabase_client.insert("reports", &report_data).await
        .map_err(|e| format!("Failed to create report: {}", e))?;
    
    let note = format!(
        "[{}] Offense Report - NIM: {}, Name: {}, Description: {}",
        Local::now().format("%Y-%m-%d %H:%M:%S"),
        student_nim, student_name, description
    );
    
    add_note_to_transaction(transaction_id, &note).await?;
    
    Ok(())
}

#[tauri::command]
pub async fn manual_upload_answer(
    transaction_id: i64,
    student_id: i64,
    file_name: String,
    file_data: Vec<u8>
) -> Result<(), String> {
    if !file_name.to_lowercase().ends_with(".zip") {
        return Err("Only .zip files are allowed".to_string());
    }
    
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", student_id);
    let students = supabase_client.get::<serde_json::Value>("student_transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get student: {}", e))?;
    
    if students.is_empty() {
        return Err("Student not found".to_string());
    }
    
    if students[0]["is_finalized"].as_bool().unwrap_or(false) {
        return Err("Cannot upload manually - student has already finalized".to_string());
    }
    
    let temp_dir = std::env::temp_dir();
    let answers_dir = temp_dir.join("sr_exam_answers");
    fs::create_dir_all(&answers_dir)
        .map_err(|e| format!("Failed to create directory: {}", e))?;
    
    let file_path = answers_dir.join(format!("{}_{}", transaction_id, file_name));
    let mut file = fs::File::create(&file_path)
        .map_err(|e| format!("Failed to create file: {}", e))?;
    file.write_all(&file_data)
        .map_err(|e| format!("Failed to write file: {}", e))?;
    
    let update_data = serde_json::json!({
        "answer_file_path": file_path.to_string_lossy().to_string()
    });
    
    let update_filter = format!("id=eq.{}", student_id);
    supabase_client.update("student_transactions", &update_filter, &update_data).await
        .map_err(|e| format!("Failed to update student: {}", e))?;
    
    Ok(())
}

#[tauri::command]
pub async fn download_student_answer_by_assistant(student_id: i64) -> Result<Option<Vec<u8>>, String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", student_id);
    let students = supabase_client.get::<serde_json::Value>("student_transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get student: {}", e))?;
    
    if students.is_empty() {
        return Err("Student not found".to_string());
    }
    
    if let Some(file_path) = students[0]["answer_file_path"].as_str() {
        if !file_path.is_empty() {
            match fs::read(file_path) {
                Ok(data) => Ok(Some(data)),
                Err(e) => Err(format!("Failed to read file: {}", e))
            }
        } else {
            Ok(None)
        }
    } else {
        Ok(None)
    }
}

#[tauri::command]
pub async fn add_transaction_note(transaction_id: i64, note: String) -> Result<(), String> {
    let formatted_note = format!(
        "[{}] {}",
        Local::now().format("%Y-%m-%d %H:%M:%S"),
        note
    );
    
    add_note_to_transaction(transaction_id, &formatted_note).await
}

#[tauri::command]
pub async fn verify_transaction(transaction_id: i64) -> Result<(), String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", transaction_id);
    let transactions = supabase_client.get::<serde_json::Value>("transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get transaction: {}", e))?;
    
    if transactions.is_empty() {
        return Err("Transaction not found".to_string());
    }
    
    let transaction = &transactions[0];
    let exam_date = transaction["exam_date"].as_str().unwrap_or("");
    let end_time = transaction["end_time"].as_str().unwrap_or("");
    
    let now = Local::now();
    let current_date = now.format("%Y-%m-%d").to_string();
    let current_time = now.format("%H:%M:%S").to_string();
    
    if current_date == exam_date {
        if let (Ok(end), Ok(current)) = (
            NaiveTime::parse_from_str(end_time, "%H:%M:%S"),
            NaiveTime::parse_from_str(&current_time, "%H:%M:%S")
        ) {
            use chrono::Duration;
            let thirty_mins_before = end - Duration::minutes(30);
            let thirty_mins_after = end + Duration::minutes(30);
            
            if current < thirty_mins_before || current > thirty_mins_after {
                return Err("Transaction can only be verified 30 minutes before to 30 minutes after the exam ends".to_string());
            }
        }
    }
    
    let update_data = serde_json::json!({
        "is_verified": true
    });
    
    let update_filter = format!("id=eq.{}", transaction_id);
    supabase_client.update("transactions", &update_filter, &update_data).await
        .map_err(|e| format!("Failed to verify transaction: {}", e))?;
    
    Ok(())
}

async fn add_note_to_transaction(transaction_id: i64, new_note: &str) -> Result<(), String> {
    let supabase_client = SupabaseClient::new();
    
    let query = format!("id=eq.{}", transaction_id);
    let transactions = supabase_client.get::<serde_json::Value>("transactions", Some(&query)).await
        .map_err(|e| format!("Failed to get transaction: {}", e))?;
    
    if transactions.is_empty() {
        return Err("Transaction not found".to_string());
    }
    
    let current_notes = transactions[0]["notes"].as_str().unwrap_or("");
    let updated_notes = if current_notes.is_empty() {
        new_note.to_string()
    } else {
        format!("{}\n{}", current_notes, new_note)
    };
    
    let update_data = serde_json::json!({
        "notes": updated_notes
    });
    
    let update_filter = format!("id=eq.{}", transaction_id);
    supabase_client.update("transactions", &update_filter, &update_data).await
        .map_err(|e| format!("Failed to update notes: {}", e))?;
    
    Ok(())
}
