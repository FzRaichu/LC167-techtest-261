use crate::supabase::client::SupabaseClient;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ProctoringSchedule {
    pub id: i64,
    pub assistant_initial: String,
    pub transaction_id: i64,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub subject_code: String,
    pub subject_name: String,
    pub room_number: String,
    pub campus: String,
    pub schedule_type: String,
    pub is_finished: bool,
}

#[tauri::command]
pub async fn get_proctoring_schedules(
    user_initial: String,
    include_finished: bool,
) -> Result<Vec<ProctoringSchedule>, String> {
    let supabase_client = SupabaseClient::new();

    let filter = format!("assistant_initial=eq.{}", user_initial);
    let assistant_schedules: Vec<serde_json::Value> = supabase_client
        .get("assistant_schedules", Some(&filter))
        .await?;

    let now = chrono::Local::now();
    let current_date = now.format("%Y-%m-%d").to_string();
    let current_time = now.format("%H:%M:%S").to_string();

    let mut result: Vec<ProctoringSchedule> = Vec::new();

    for schedule in assistant_schedules {
        let transaction_id = schedule["transaction_id"].as_i64().unwrap_or(0);
        let exam_date = schedule["exam_date"].as_str().unwrap_or("").to_string();
        let end_time = schedule["end_time"].as_str().unwrap_or("").to_string();

        let is_finished = if exam_date < current_date {
            true
        } else if exam_date == current_date {
            end_time < current_time
        } else {
            false
        };

        if !include_finished && is_finished {
            continue;
        }

        let tx_filter = format!("id=eq.{}", transaction_id);
        let transactions: Vec<serde_json::Value> = supabase_client
            .get("transactions", Some(&tx_filter))
            .await?;

        if let Some(tx) = transactions.first() {
            result.push(ProctoringSchedule {
                id: schedule["id"].as_i64().unwrap_or(0),
                assistant_initial: schedule["assistant_initial"]
                    .as_str()
                    .unwrap_or("")
                    .to_string(),
                transaction_id,
                exam_date: exam_date.clone(),
                start_time: schedule["start_time"].as_str().unwrap_or("").to_string(),
                end_time: end_time.clone(),
                subject_code: tx["subject_code"].as_str().unwrap_or("").to_string(),
                subject_name: tx["subject_name"].as_str().unwrap_or("").to_string(),
                room_number: tx["room_number"].as_str().unwrap_or("").to_string(),
                campus: tx["campus"].as_str().unwrap_or("").to_string(),
                schedule_type: schedule["schedule_type"]
                    .as_str()
                    .unwrap_or("proctoring")
                    .to_string(),
                is_finished,
            });
        }
    }

    result.sort_by(|a, b| {
        let date_cmp = a.exam_date.cmp(&b.exam_date);
        if date_cmp == std::cmp::Ordering::Equal {
            a.start_time.cmp(&b.start_time)
        } else {
            date_cmp
        }
    });

    Ok(result)
}
