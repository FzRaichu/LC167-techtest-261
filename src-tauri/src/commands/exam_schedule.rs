use crate::supabase::client::SupabaseClient;
use crate::supabase::types::{ExamSchedule, ExamScheduleInsert, ExamScheduleUpdate};

#[tauri::command]
pub async fn create_exam_schedule(schedule: ExamScheduleInsert) -> Result<(), String> {
    let client = SupabaseClient::new();

    client.insert("exam_schedule", &schedule).await?;
    // println!("INSERT URL = {}/rest/v1/{}", self.url, table);
    Ok(())
}

#[tauri::command]
pub async fn get_all_exam_schedules() -> Result<Vec<ExamSchedule>, String> {
    let client = SupabaseClient::new();

    let rows = client.get::<ExamSchedule>("exam_schedule", None).await?;
    Ok(rows)
}

#[tauri::command]
pub async fn update_exam_schedule(id: i64, schedule: ExamScheduleUpdate) -> Result<(), String> {
    let client = SupabaseClient::new();

    let filter = format!("id=eq.{}", id);
    client.update("exam_schedule", &filter, &schedule).await?;
    Ok(())
}

#[tauri::command]
pub async fn delete_exam_schedule(id: i64) -> Result<(), String> {
    let client = SupabaseClient::new();

    let filter = format!("id=eq.{}", id);
    client.delete("exam_schedule", &filter).await?;
    Ok(())
}