use crate::supabase::client::SupabaseClient;
use crate::services::refresh_service;
use serde::{Deserialize, Serialize};
use chrono::NaiveDate;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TransactionView {
    pub id: i64,
    pub exam_date: String,
    pub room_number: String,
    pub campus: String,
    pub subject_code: String,
    pub subject_name: String,
    pub start_time: String,
    pub end_time: String,
    pub status: String,
    pub proctoring_assistants: Vec<String>,
    pub created_by_initial: String,
}

#[derive(Debug, Deserialize, Clone)]
pub struct TransactionFilter {
    pub date_from: Option<String>,
    pub date_to: Option<String>,
    pub room_number: Option<String>,
    pub subject_code: Option<String>,
    pub subject_name: Option<String>,
    pub status: Option<String>,
    pub assistant_initial: Option<String>,
}

trait Specification<T> {
    fn is_satisfied_by(&self, item: &T) -> bool;
}

struct DateRangeSpecification {
    date_from: Option<NaiveDate>,
    date_to: Option<NaiveDate>,
}

impl Specification<TransactionView> for DateRangeSpecification {
    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        if let Ok(item_date) = NaiveDate::parse_from_str(&item.exam_date, "%Y-%m-%d") {
            if let Some(from) = &self.date_from {
                if item_date < *from {
                    return false;
                }
            }
            if let Some(to) = &self.date_to {
                if item_date > *to {
                    return false;
                }
            }
            true
        } else {
            false
        }
    }
}

struct RoomSpecification {
    room_number: String,
}

impl Specification<TransactionView> for RoomSpecification {
    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        item.room_number.to_lowercase().contains(&self.room_number.to_lowercase())
    }
}

struct SubjectCodeSpecification {
    subject_code: String,
}

impl Specification<TransactionView> for SubjectCodeSpecification {
    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        item.subject_code.to_lowercase().contains(&self.subject_code.to_lowercase())
    }
}

struct SubjectNameSpecification {
    subject_name: String,
}

impl Specification<TransactionView> for SubjectNameSpecification {
    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        item.subject_name.to_lowercase().contains(&self.subject_name.to_lowercase())
    }
}

struct StatusSpecification {
    status: String,
}

impl Specification<TransactionView> for StatusSpecification {
    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        item.status.to_lowercase() == self.status.to_lowercase()
    }
}

struct AssistantSpecification {
    assistant_initial: String,
}

impl Specification<TransactionView> for AssistantSpecification {
    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        item.proctoring_assistants.iter().any(|a| 
            a.to_lowercase().contains(&self.assistant_initial.to_lowercase())
        )
    }
}

struct CompositeSpecification {
    specifications: Vec<Box<dyn Specification<TransactionView>>>,
}

impl CompositeSpecification {
    fn new() -> Self {
        CompositeSpecification {
            specifications: Vec::new(),
        }
    }

    fn add(&mut self, spec: Box<dyn Specification<TransactionView>>) {
        self.specifications.push(spec);
    }

    fn is_satisfied_by(&self, item: &TransactionView) -> bool {
        self.specifications.iter().all(|spec| spec.is_satisfied_by(item))
    }
}

#[tauri::command]
pub async fn get_all_transactions(filter: TransactionFilter) -> Result<Vec<TransactionView>, String> {
    let _ = refresh_service::refresh_transaction_statuses().await;
    
    let supabase_client = SupabaseClient::new();

    let transactions: Vec<serde_json::Value> = supabase_client
        .get("transactions", None)
        .await?;

    let assistant_schedules: Vec<serde_json::Value> = supabase_client
        .get("assistant_schedules", None)
        .await?;

    let mut transaction_views: Vec<TransactionView> = Vec::new();

    for tx in transactions {
        let transaction_id = tx["id"].as_i64().unwrap_or(0);

        let assistants: Vec<String> = assistant_schedules
            .iter()
            .filter(|a| a["transaction_id"].as_i64().unwrap_or(-1) == transaction_id)
            .filter_map(|a| a["assistant_initial"].as_str().map(|s| s.to_string()))
            .collect();

        transaction_views.push(TransactionView {
            id: transaction_id,
            exam_date: tx["exam_date"].as_str().unwrap_or("").to_string(),
            room_number: tx["room_number"].as_str().unwrap_or("").to_string(),
            campus: tx["campus"].as_str().unwrap_or("").to_string(),
            subject_code: tx["subject_code"].as_str().unwrap_or("").to_string(),
            subject_name: tx["subject_name"].as_str().unwrap_or("").to_string(),
            start_time: tx["start_time"].as_str().unwrap_or("").to_string(),
            end_time: tx["end_time"].as_str().unwrap_or("").to_string(),
            status: tx["status"].as_str().unwrap_or("").to_string(),
            proctoring_assistants: assistants,
            created_by_initial: tx["created_by_initial"].as_str().unwrap_or("").to_string(),
        });
    }

    let mut composite_spec = CompositeSpecification::new();

    if filter.date_from.is_some() || filter.date_to.is_some() {
        let date_from = filter.date_from
            .as_ref()
            .and_then(|d| NaiveDate::parse_from_str(d, "%Y-%m-%d").ok());
        let date_to = filter.date_to
            .as_ref()
            .and_then(|d| NaiveDate::parse_from_str(d, "%Y-%m-%d").ok());
        
        composite_spec.add(Box::new(DateRangeSpecification {
            date_from,
            date_to,
        }));
    }

    if let Some(room) = filter.room_number {
        if !room.is_empty() {
            composite_spec.add(Box::new(RoomSpecification {
                room_number: room,
            }));
        }
    }

    if let Some(code) = filter.subject_code {
        if !code.is_empty() {
            composite_spec.add(Box::new(SubjectCodeSpecification {
                subject_code: code,
            }));
        }
    }

    if let Some(name) = filter.subject_name {
        if !name.is_empty() {
            composite_spec.add(Box::new(SubjectNameSpecification {
                subject_name: name,
            }));
        }
    }

    if let Some(status) = filter.status {
        if !status.is_empty() {
            composite_spec.add(Box::new(StatusSpecification {
                status,
            }));
        }
    }
    if let Some(assistant) = filter.assistant_initial {
        if !assistant.is_empty() {
            composite_spec.add(Box::new(AssistantSpecification {
                assistant_initial: assistant,
            }));
        }
    }

    let filtered_transactions: Vec<TransactionView> = transaction_views
        .into_iter()
        .filter(|tx| composite_spec.is_satisfied_by(tx))
        .collect();

    Ok(filtered_transactions)
}
