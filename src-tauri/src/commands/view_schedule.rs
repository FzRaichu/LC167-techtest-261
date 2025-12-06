use crate::supabase::client::SupabaseClient;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AssistantScheduleView {
    pub assistant_initial: String,
    pub generation: String,
    pub subject_code: String,
    pub subject_name: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub shift: u8,
    pub transaction_id: i64,
    pub room_number: String,
    pub campus: String,
    pub status: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct StudentScheduleView {
    pub nim: String,
    pub subject_code: String,
    pub subject_name: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub shift: u8,
    pub transaction_id: i64,
    pub room_number: String,
    pub campus: String,
    pub status: String,
}

fn calculate_shift(start_time: &str) -> u8 {
    let start_hour = start_time.split(':').next()
        .and_then(|h| h.parse::<u8>().ok())
        .unwrap_or(0);
    
    match start_hour {
        7 | 8 => 1,
        9 | 10 => 2,
        11 | 12 => 3,
        13 | 14 => 4,
        15 | 16 => 5,
        17 | 18 => 6,
        19 | 20 => 7,
        _ => 0,
    }
}

#[tauri::command]
pub async fn get_assistant_schedules() -> Result<Vec<AssistantScheduleView>, String> {
    let supabase_client = SupabaseClient::new();

    let assistant_schedules: Vec<serde_json::Value> = supabase_client
        .get("assistant_schedules", None)
        .await?;

    let transactions: Vec<serde_json::Value> = supabase_client
        .get("transactions", None)
        .await?;

    let transaction_map: HashMap<i64, &serde_json::Value> = transactions
        .iter()
        .map(|tx| (tx["id"].as_i64().unwrap_or(0), tx))
        .collect();

    let mut result: Vec<AssistantScheduleView> = Vec::new();

    for schedule in &assistant_schedules {
        let initial = schedule["assistant_initial"].as_str().unwrap_or("").to_string();
        if initial.is_empty() {
            continue;
        }

        let transaction_id = schedule["transaction_id"].as_i64().unwrap_or(0);
        let tx = match transaction_map.get(&transaction_id) {
            Some(t) => t,
            None => continue,
        };

        let start_time = schedule["start_time"].as_str().unwrap_or("").to_string();
        let end_time = schedule["end_time"].as_str().unwrap_or("").to_string();
        let shift = calculate_shift(&start_time);

        let generation = if initial.len() >= 4 {
            initial.chars().skip(initial.len() - 4).collect()
        } else {
            String::new()
        };

        result.push(AssistantScheduleView {
            assistant_initial: initial,
            generation,
            subject_code: tx["subject_code"].as_str().unwrap_or("").to_string(),
            subject_name: tx["subject_name"].as_str().unwrap_or("").to_string(),
            exam_date: schedule["exam_date"].as_str().unwrap_or("").to_string(),
            start_time,
            end_time,
            shift,
            transaction_id,
            room_number: tx["room_number"].as_str().unwrap_or("").to_string(),
            campus: tx["campus"].as_str().unwrap_or("").to_string(),
            status: tx["status"].as_str().unwrap_or("scheduled").to_string(),
        });
    }

    result.sort_by(|a, b| {
        let date_cmp = a.exam_date.cmp(&b.exam_date);
        if date_cmp == std::cmp::Ordering::Equal {
            let time_cmp = a.start_time.cmp(&b.start_time);
            if time_cmp == std::cmp::Ordering::Equal {
                a.assistant_initial.cmp(&b.assistant_initial)
            } else {
                time_cmp
            }
        } else {
            date_cmp
        }
    });

    Ok(result)
}

#[tauri::command]
pub async fn get_student_schedules() -> Result<Vec<StudentScheduleView>, String> {
    let supabase_client = SupabaseClient::new();

    let student_schedules: Vec<serde_json::Value> = supabase_client
        .get("student_schedules", None)
        .await?;

    let transactions: Vec<serde_json::Value> = supabase_client
        .get("transactions", None)
        .await?;

    let transaction_map: HashMap<i64, &serde_json::Value> = transactions
        .iter()
        .map(|tx| (tx["id"].as_i64().unwrap_or(0), tx))
        .collect();

    let mut result: Vec<StudentScheduleView> = Vec::new();

    for schedule in &student_schedules {
        let nim = schedule["nim"].as_str().unwrap_or("").to_string();
        if nim.is_empty() {
            continue;
        }

        let transaction_id = schedule["transaction_id"].as_i64().unwrap_or(0);
        let tx = match transaction_map.get(&transaction_id) {
            Some(t) => t,
            None => continue,
        };

        let start_time = schedule["start_time"].as_str().unwrap_or("").to_string();
        let end_time = schedule["end_time"].as_str().unwrap_or("").to_string();
        let shift = calculate_shift(&start_time);

        result.push(StudentScheduleView {
            nim,
            subject_code: tx["subject_code"].as_str().unwrap_or("").to_string(),
            subject_name: tx["subject_name"].as_str().unwrap_or("").to_string(),
            exam_date: schedule["exam_date"].as_str().unwrap_or("").to_string(),
            start_time,
            end_time,
            shift,
            transaction_id,
            room_number: tx["room_number"].as_str().unwrap_or("").to_string(),
            campus: tx["campus"].as_str().unwrap_or("").to_string(),
            status: tx["status"].as_str().unwrap_or("scheduled").to_string(),
        });
    }

    result.sort_by(|a, b| {
        let date_cmp = a.exam_date.cmp(&b.exam_date);
        if date_cmp == std::cmp::Ordering::Equal {
            let time_cmp = a.start_time.cmp(&b.start_time);
            if time_cmp == std::cmp::Ordering::Equal {
                a.nim.cmp(&b.nim)
            } else {
                time_cmp
            }
        } else {
            date_cmp
        }
    });

    Ok(result)
}
