use crate::supabase::client::SupabaseClient;
use crate::supabase::types::Transaction;
use chrono::Local;

pub async fn refresh_transaction_statuses() -> Result<(), String> {
    let supabase_client = SupabaseClient::new();
    
    let now = Local::now();
    let current_date = now.format("%Y-%m-%d").to_string();
    let current_time = now.format("%H:%M:%S").to_string();
    let transactions: Vec<Transaction> = supabase_client
        .get("transactions", None)
        .await?;
    
    for transaction in transactions {
        if transaction.status == "verified" || transaction.status == "finished" {
            continue;
        }
        
        let mut new_status: Option<String> = None;
        
        match transaction.status.as_str() {
            "scheduled" => {
                if transaction.exam_date == current_date {
                    if current_time >= transaction.start_time && current_time <= transaction.end_time {
                        new_status = Some("ongoing".to_string());
                    } else if current_time > transaction.end_time {
                        new_status = Some("finished".to_string());
                    }
                } else if transaction.exam_date < current_date {
                    new_status = Some("scheduled".to_string());
                }
            },
            "ongoing" => {
                if transaction.exam_date == current_date {
                    if current_time > transaction.end_time {
                        new_status = Some("finished".to_string());
                    }
                } else if transaction.exam_date < current_date {
                    new_status = Some("finished".to_string());
                }
            },
            _ => {
                new_status = None;
            }
        }
        
        if let Some(new_status_value) = new_status {
            let update_data = serde_json::json!({
                "status": new_status_value
            });
            
            let filter = format!("id=eq.{}", transaction.id.unwrap_or(0));
            
            supabase_client.update("transactions", &filter, &update_data).await?;
        }
    }
    
    Ok(())
}

pub async fn refresh_single_transaction_status(transaction_id: i64) -> Result<String, String> {
    let supabase_client = SupabaseClient::new();
    
    let now = Local::now();
    let current_date = now.format("%Y-%m-%d").to_string();
    let current_time = now.format("%H:%M:%S").to_string();
    
    let filter = format!("id=eq.{}", transaction_id);
    let transactions: Vec<Transaction> = supabase_client
        .get("transactions", Some(&filter))
        .await?;
    
    let transaction = transactions.first()
        .ok_or_else(|| format!("Transaction {} not found", transaction_id))?;
    
    if transaction.status == "verified" {
        return Ok(transaction.status.clone());
    }
    
    let mut new_status = transaction.status.clone();
    
    match transaction.status.as_str() {
        "scheduled" => {
            if transaction.exam_date == current_date {
                if current_time >= transaction.start_time && current_time <= transaction.end_time {
                    new_status = "ongoing".to_string();
                } else if current_time > transaction.end_time {
                    new_status = "finished".to_string();
                }
            } else if transaction.exam_date < current_date {
                new_status = "scheduled".to_string();
            }
        },
        "ongoing" => {
            if transaction.exam_date == current_date {
                if current_time > transaction.end_time {
                    new_status = "finished".to_string();
                }
            } else if transaction.exam_date < current_date {
                new_status = "finished".to_string();
            }
        },
        _ => {}
    }
    if new_status != transaction.status {
        let update_data = serde_json::json!({
            "status": new_status
        });
        
        let filter = format!("id=eq.{}", transaction_id);
        supabase_client.update("transactions", &filter, &update_data).await?;
    }
    
    Ok(new_status)
}