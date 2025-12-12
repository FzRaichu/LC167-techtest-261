use crate::supabase::client::SupabaseClient;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ReportTransaction {
    pub id: i64,
    pub subject_code: String,
    pub subject_name: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: String,
    pub proctoring_assistants: Vec<String>,
    pub report_count: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ReportDetail {
    pub id: i64,
    pub transaction_id: i64,
    pub student_nim: String,
    pub student_name: String,
    pub seat_number: String,
    pub offense_type: String,
    pub description: String,
    pub evidence_paths: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TransactionReportDetail {
    pub transaction: ReportTransaction,
    pub reports: Vec<ReportDetail>,
}

#[derive(Debug, Deserialize, Clone)]
pub struct ReportFilter {
    pub exam_date: Option<String>,
    pub room_number: Option<String>,
    pub assistant_initial: Option<String>,
    pub subject_name: Option<String>,
}

trait Specification<T> {
    fn is_satisfied_by(&self, item: &T) -> bool;
}

struct DateSpecification {
    exam_date: String,
}

impl Specification<ReportTransaction> for DateSpecification {
    fn is_satisfied_by(&self, item: &ReportTransaction) -> bool {
        item.exam_date == self.exam_date
    }
}

struct RoomSpecification {
    room_number: String,
}

impl Specification<ReportTransaction> for RoomSpecification {
    fn is_satisfied_by(&self, item: &ReportTransaction) -> bool {
        item.room_number.to_lowercase().contains(&self.room_number.to_lowercase())
    }
}

struct AssistantSpecification {
    assistant_initial: String,
}

impl Specification<ReportTransaction> for AssistantSpecification {
    fn is_satisfied_by(&self, item: &ReportTransaction) -> bool {
        item.proctoring_assistants.iter().any(|a| 
            a.to_lowercase().contains(&self.assistant_initial.to_lowercase())
        )
    }
}

struct SubjectNameSpecification {
    subject_name: String,
}

impl Specification<ReportTransaction> for SubjectNameSpecification {
    fn is_satisfied_by(&self, item: &ReportTransaction) -> bool {
        item.subject_name.to_lowercase().contains(&self.subject_name.to_lowercase())
    }
}

struct CompositeSpecification {
    specifications: Vec<Box<dyn Specification<ReportTransaction>>>,
}

impl CompositeSpecification {
    fn new() -> Self {
        CompositeSpecification {
            specifications: Vec::new(),
        }
    }

    fn add(&mut self, spec: Box<dyn Specification<ReportTransaction>>) {
        self.specifications.push(spec);
    }

    fn is_satisfied_by(&self, item: &ReportTransaction) -> bool {
        self.specifications.iter().all(|spec| spec.is_satisfied_by(item))
    }
}

#[tauri::command]
pub async fn get_transactions_with_reports(filter: ReportFilter) -> Result<Vec<ReportTransaction>, String> {
    let supabase_client = SupabaseClient::new();

    let reports = supabase_client
        .get::<serde_json::Value>("reports", None)
        .await
        .map_err(|e| format!("Failed to get reports: {}", e))?;

    let mut transaction_ids: Vec<i64> = reports
        .iter()
        .filter_map(|r| r["transaction_id"].as_i64())
        .collect();
    transaction_ids.sort_unstable();
    transaction_ids.dedup();

    let mut result = Vec::new();

    for transaction_id in transaction_ids {
        let query = format!("id=eq.{}", transaction_id);
        let transactions = supabase_client
            .get::<serde_json::Value>("transactions", Some(&query))
            .await
            .map_err(|e| format!("Failed to get transaction: {}", e))?;

        if let Some(transaction) = transactions.first() {
            let assistant_query = format!("transaction_id=eq.{}", transaction_id);
            let assistants = supabase_client
                .get::<serde_json::Value>("proctor_assignments", Some(&assistant_query))
                .await
                .map_err(|e| format!("Failed to get assistants: {}", e))?;

            let assistant_names: Vec<String> = assistants
                .iter()
                .filter_map(|a| a["assistant_initial"].as_str().map(|s| s.to_string()))
                .collect();

            let report_count = reports
                .iter()
                .filter(|r| r["transaction_id"].as_i64() == Some(transaction_id))
                .count() as i64;

            result.push(ReportTransaction {
                id: transaction["id"].as_i64().unwrap_or(0),
                subject_code: transaction["subject_code"].as_str().unwrap_or("").to_string(),
                subject_name: transaction["subject_name"].as_str().unwrap_or("").to_string(),
                exam_date: transaction["exam_date"].as_str().unwrap_or("").to_string(),
                start_time: transaction["start_time"].as_str().unwrap_or("").to_string(),
                end_time: transaction["end_time"].as_str().unwrap_or("").to_string(),
                room_number: transaction["room_number"].as_str().unwrap_or("").to_string(),
                campus: transaction["campus"].as_str().unwrap_or("").to_string(),
                proctoring_assistants: assistant_names,
                report_count,
            });
        }
    }
    let mut composite_spec = CompositeSpecification::new();

    if let Some(date) = filter.exam_date {
        if !date.is_empty() {
            composite_spec.add(Box::new(DateSpecification {
                exam_date: date,
            }));
        }
    }

    if let Some(room) = filter.room_number {
        if !room.is_empty() {
            composite_spec.add(Box::new(RoomSpecification {
                room_number: room,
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

    if let Some(subject) = filter.subject_name {
        if !subject.is_empty() {
            composite_spec.add(Box::new(SubjectNameSpecification {
                subject_name: subject,
            }));
        }
    }

    let filtered_result: Vec<ReportTransaction> = result
        .into_iter()
        .filter(|tx| composite_spec.is_satisfied_by(tx))
        .collect();

    let mut sorted_result = filtered_result;
    sorted_result.sort_by(|a, b| b.exam_date.cmp(&a.exam_date));

    Ok(sorted_result)
}

#[tauri::command]
pub async fn get_transaction_reports(transaction_id: i64) -> Result<TransactionReportDetail, String> {
    let supabase_client = SupabaseClient::new();

    let query = format!("id=eq.{}", transaction_id);
    let transactions = supabase_client
        .get::<serde_json::Value>("transactions", Some(&query))
        .await
        .map_err(|e| format!("Failed to get transaction: {}", e))?;

    let transaction = transactions
        .first()
        .ok_or_else(|| "Transaction not found".to_string())?;

    let assistant_query = format!("transaction_id=eq.{}", transaction_id);
    let assistants = supabase_client
        .get::<serde_json::Value>("proctor_assignments", Some(&assistant_query))
        .await
        .map_err(|e| format!("Failed to get assistants: {}", e))?;

    let assistant_names: Vec<String> = assistants
        .iter()
        .filter_map(|a| a["assistant_initial"].as_str().map(|s| s.to_string()))
        .collect();

    let report_query = format!("transaction_id=eq.{}", transaction_id);
    let reports = supabase_client
        .get::<serde_json::Value>("reports", Some(&report_query))
        .await
        .map_err(|e| format!("Failed to get reports: {}", e))?;

    let student_query = format!("transaction_id=eq.{}", transaction_id);
    let students = supabase_client
        .get::<serde_json::Value>("student_transactions", Some(&student_query))
        .await
        .map_err(|e| format!("Failed to get student transactions: {}", e))?;

    let report_details: Vec<ReportDetail> = reports
        .iter()
        .map(|r| {
            let student_nim = r["student_nim"].as_str().unwrap_or("");
            let seat_number = students
                .iter()
                .find(|s| s["nim"].as_str() == Some(student_nim))
                .and_then(|s| s["seat_number"].as_str())
                .unwrap_or("")
                .to_string();

            ReportDetail {
                id: r["id"].as_i64().unwrap_or(0),
                transaction_id: r["transaction_id"].as_i64().unwrap_or(0),
                student_nim: student_nim.to_string(),
                student_name: r["student_name"].as_str().unwrap_or("").to_string(),
                seat_number,
                offense_type: r["offense_type"].as_str().unwrap_or("").to_string(),
                description: r["description"].as_str().unwrap_or("").to_string(),
                evidence_paths: r["evidence_paths"].as_str().map(|s| s.to_string()),
                created_at: r["created_at"].as_str().unwrap_or("").to_string(),
            }
        })
        .collect();

    Ok(TransactionReportDetail {
        transaction: ReportTransaction {
            id: transaction["id"].as_i64().unwrap_or(0),
            subject_code: transaction["subject_code"].as_str().unwrap_or("").to_string(),
            subject_name: transaction["subject_name"].as_str().unwrap_or("").to_string(),
            exam_date: transaction["exam_date"].as_str().unwrap_or("").to_string(),
            start_time: transaction["start_time"].as_str().unwrap_or("").to_string(),
            end_time: transaction["end_time"].as_str().unwrap_or("").to_string(),
            room_number: transaction["room_number"].as_str().unwrap_or("").to_string(),
            campus: transaction["campus"].as_str().unwrap_or("").to_string(),
            proctoring_assistants: assistant_names,
            report_count: report_details.len() as i64,
        },
        reports: report_details,
    })
}
