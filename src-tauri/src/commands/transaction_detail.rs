use crate::supabase::client::SupabaseClient;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TransactionDetail {
    pub id: i64,
    pub subject_code: String,
    pub subject_name: String,
    pub class_codes: Vec<String>,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: String,
    pub status: String,
    pub created_by_initial: String,
    pub case_file_url: Option<String>,
    pub student_count: i32,
    pub assistant_count: i32,
}

#[tauri::command]
pub async fn get_transaction_detail(transaction_id: i64) -> Result<TransactionDetail, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("id=eq.{}", transaction_id);
    let transactions: Vec<serde_json::Value> = supabase_client
        .get("transactions", Some(&filter))
        .await?;

    if transactions.is_empty() {
        return Err("Transaction not found".to_string());
    }

    let tx = &transactions[0];

    let student_filter = format!("transaction_id=eq.{}", transaction_id);
    let students: Vec<serde_json::Value> = supabase_client
        .get("student_transactions", Some(&student_filter))
        .await?;

    let assistant_filter = format!("transaction_id=eq.{}", transaction_id);
    let assistants: Vec<serde_json::Value> = supabase_client
        .get("assistant_schedules", Some(&assistant_filter))
        .await?;

    Ok(TransactionDetail {
        id: tx["id"].as_i64().unwrap_or(0),
        subject_code: tx["subject_code"].as_str().unwrap_or("").to_string(),
        subject_name: tx["subject_name"].as_str().unwrap_or("").to_string(),
        class_codes: serde_json::from_value(tx["class_codes"].clone()).unwrap_or_default(),
        exam_date: tx["exam_date"].as_str().unwrap_or("").to_string(),
        start_time: tx["start_time"].as_str().unwrap_or("").to_string(),
        end_time: tx["end_time"].as_str().unwrap_or("").to_string(),
        room_number: tx["room_number"].as_str().unwrap_or("").to_string(),
        campus: tx["campus"].as_str().unwrap_or("").to_string(),
        status: tx["status"].as_str().unwrap_or("").to_string(),
        created_by_initial: tx["created_by_initial"].as_str().unwrap_or("").to_string(),
        case_file_url: tx["case_file_url"].as_str().map(|s| s.to_string()),
        student_count: students.len() as i32,
        assistant_count: assistants.len() as i32,
    })
}

#[tauri::command]
pub async fn upload_case_file(
    transaction_id: i64,
    file_name: String,
    file_data: Vec<u8>,
) -> Result<String, String> {
    let supabase_client = SupabaseClient::new();

    if !file_name.to_lowercase().ends_with(".zip") {
        return Err("Only .zip files are allowed".to_string());
    }

    let temp_dir = std::env::temp_dir().join("sr_exam_cases");
    fs::create_dir_all(&temp_dir).map_err(|e| format!("Failed to create directory: {}", e))?;

    let file_path = temp_dir.join(format!("{}_{}", transaction_id, file_name));

    fs::write(&file_path, file_data).map_err(|e| format!("Failed to write file: {}", e))?;

    let path_str = file_path
        .to_str()
        .ok_or_else(|| "Invalid file path".to_string())?
        .to_string();

    #[derive(serde::Serialize)]
    struct CaseFileUpdate {
        case_file_url: String,
    }

    let update_data = CaseFileUpdate {
        case_file_url: path_str.clone(),
    };

    supabase_client
        .update("transactions", &format!("id=eq.{}", transaction_id), &update_data)
        .await?;

    Ok("Case file uploaded successfully".to_string())
}

#[tauri::command]
pub async fn download_case_file(transaction_id: i64) -> Result<Option<Vec<u8>>, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("id=eq.{}", transaction_id);
    let transactions: Vec<serde_json::Value> = supabase_client
        .get("transactions", Some(&filter))
        .await?;

    if transactions.is_empty() {
        return Err("Transaction not found".to_string());
    }

    let tx = &transactions[0];

    if let Some(path) = tx["case_file_url"].as_str() {
        let file_path = PathBuf::from(path);

        if !file_path.exists() {
            return Err(format!("File not found at path: {}", path));
        }

        let file_data = fs::read(&file_path).map_err(|e| format!("Error reading file: {}", e))?;
        return Ok(Some(file_data));
    } else {
        return Err("No case file has been uploaded yet".to_string());
    }
}
