use crate::supabase::client::SupabaseClient;
use crate::supabase::types::Transaction;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::fs;
use std::io::Write;

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StudentTransactionDetail {
    pub id: i64,
    pub transaction_id: i64,
    pub subject_code: String,
    pub subject_name: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: String,
    pub seat_number: String,
    pub status: String,
    pub is_finalized: bool,
    pub answer_file_path: Option<String>,
    pub case_file_url: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct OngoingExam {
    pub transaction_detail: StudentTransactionDetail,
    pub is_ongoing: bool,
}

#[tauri::command]
pub async fn get_student_transactions(nim: String) -> Result<Vec<StudentTransactionDetail>, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("nim=eq.{}", nim);
    let student_txs: Vec<serde_json::Value> = supabase_client
        .get("student_transactions", Some(&filter))
        .await?;

    let mut result = Vec::new();

    for st in student_txs {
        let transaction_id = st["transaction_id"].as_i64().unwrap_or(0);
        let filter = format!("id=eq.{}", transaction_id);
        let transactions: Vec<Transaction> = supabase_client
            .get("transactions", Some(&filter))
            .await?;

        if let Some(tx) = transactions.first() {
            result.push(StudentTransactionDetail {
                id: st["id"].as_i64().unwrap_or(0),
                transaction_id,
                subject_code: tx.subject_code.clone(),
                subject_name: tx.subject_name.clone(),
                exam_date: tx.exam_date.clone(),
                start_time: tx.start_time.clone(),
                end_time: tx.end_time.clone(),
                room_number: tx.room_number.clone(),
                campus: tx.campus.clone(),
                seat_number: st["seat_number"].as_str().unwrap_or("").to_string(),
                status: st["status"].as_str().unwrap_or("assigned").to_string(),
                is_finalized: st["status"].as_str().unwrap_or("") == "finalized",
                answer_file_path: st["answer_file_path"].as_str().map(|s| s.to_string()),
                case_file_url: tx.case_file_url.as_ref().cloned(),
            });
        }
    }

    Ok(result)
}

#[tauri::command]
pub async fn check_ongoing_exam(nim: String) -> Result<Option<OngoingExam>, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("nim=eq.{}", nim);
    let student_txs: Vec<serde_json::Value> = supabase_client
        .get("student_transactions", Some(&filter))
        .await?;

    let now = chrono::Local::now();
    let current_date = now.format("%Y-%m-%d").to_string();
    let current_time = now.format("%H:%M:%S").to_string();

    for st in student_txs {
        let transaction_id = st["transaction_id"].as_i64().unwrap_or(0);
        
        let filter = format!("id=eq.{}", transaction_id);
        let transactions: Vec<Transaction> = supabase_client
            .get("transactions", Some(&filter))
            .await?;

        if let Some(tx) = transactions.first() {
            let schedule_filter = format!("nim=eq.{}&transaction_id=eq.{}", nim, transaction_id);
            let schedules: Vec<serde_json::Value> = supabase_client
                .get("student_schedules", Some(&schedule_filter))
                .await?;

            let actual_end_time = if let Some(schedule) = schedules.first() {
                schedule["end_time"]
                    .as_str()
                    .unwrap_or(&tx.end_time)
                    .to_string()
            } else {
                tx.end_time.clone()
            };

            if tx.exam_date == current_date 
                && tx.start_time <= current_time 
                && actual_end_time >= current_time 
                && (tx.status == "scheduled" || tx.status == "ongoing") {
                
                return Ok(Some(OngoingExam {
                    transaction_detail: StudentTransactionDetail {
                        id: st["id"].as_i64().unwrap_or(0),
                        transaction_id,
                        subject_code: tx.subject_code.clone(),
                        subject_name: tx.subject_name.clone(),
                        exam_date: tx.exam_date.clone(),
                        start_time: tx.start_time.clone(),
                        end_time: tx.end_time.clone(),
                        room_number: tx.room_number.clone(),
                        campus: tx.campus.clone(),
                        seat_number: st["seat_number"].as_str().unwrap_or("").to_string(),
                        status: st["status"].as_str().unwrap_or("assigned").to_string(),
                        is_finalized: st["status"].as_str().unwrap_or("") == "finalized",
                        answer_file_path: st["answer_file_path"].as_str().map(|s| s.to_string()),
                        case_file_url: tx.case_file_url.as_ref().cloned(),
                    },
                    is_ongoing: true,
                }));
            }
        }
    }

    Ok(None)
}

#[tauri::command]
pub async fn upload_student_answer(
    student_transaction_id: i64,
    file_name: String,
    file_data: Vec<u8>,
) -> Result<String, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("id=eq.{}", student_transaction_id);
    let student_txs: Vec<serde_json::Value> = supabase_client
        .get("student_transactions", Some(&filter))
        .await?;

    if student_txs.is_empty() {
        return Err("Transaction not found".to_string());
    }

    let st = &student_txs[0];
    if st["status"].as_str().unwrap_or("") == "finalized" {
        return Err("Cannot upload answer for finalized transaction".to_string());
    }

    if !file_name.ends_with(".zip") {
        return Err("Only .zip files are allowed".to_string());
    }

    let app_data_dir = std::env::temp_dir().join("sr_exam_answers");
    fs::create_dir_all(&app_data_dir).map_err(|e| e.to_string())?;

    let file_path = app_data_dir.join(format!("{}_{}", student_transaction_id, file_name));
    
    let mut file = fs::File::create(&file_path).map_err(|e| e.to_string())?;
    file.write_all(&file_data).map_err(|e| e.to_string())?;

    let update_data = serde_json::json!({
        "answer_file_path": file_path.to_string_lossy().to_string(),
    });

    supabase_client
        .update("student_transactions", &filter, &update_data)
        .await?;

    Ok(file_path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn download_student_answer(
    student_transaction_id: i64,
) -> Result<Option<Vec<u8>>, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("id=eq.{}", student_transaction_id);
    let student_txs: Vec<serde_json::Value> = supabase_client
        .get("student_transactions", Some(&filter))
        .await?;

    if student_txs.is_empty() {
        return Err("Student transaction not found".to_string());
    }

    let st = &student_txs[0];
    
    if let Some(path) = st["answer_file_path"].as_str() {
        let file_path = PathBuf::from(path);
        
        if !file_path.exists() {
            return Err(format!("File not found at path: {}", path));
        }
        
        let file_data = fs::read(&file_path).map_err(|e| format!("Error reading file: {}", e))?;
        return Ok(Some(file_data));
    } else {
        return Err("No answer file has been uploaded yet".to_string());
    }
}

#[tauri::command]
pub async fn finalize_student_answer(
    student_transaction_id: i64,
) -> Result<(), String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("id=eq.{}", student_transaction_id);
    let student_txs: Vec<serde_json::Value> = supabase_client
        .get("student_transactions", Some(&filter))
        .await?;

    if student_txs.is_empty() {
        return Err("Transaction not found".to_string());
    }

    let st = &student_txs[0];
    if st["status"].as_str().unwrap_or("") == "finalized" {
        return Err("Transaction already finalized".to_string());
    }

    if st["answer_file_path"].as_str().is_none() {
        return Err("Please upload your answer before finalizing".to_string());
    }

    let update_data = serde_json::json!({
        "status": "finalized",
    });

    supabase_client
        .update("student_transactions", &filter, &update_data)
        .await?;

    Ok(())
}
