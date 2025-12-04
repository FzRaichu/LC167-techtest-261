use crate::graphql::client::GraphQLClient;
use crate::supabase::client::SupabaseClient;
use crate::supabase::types::{
    AssistantAllocationResponse, AssistantAllocationResult, AssistantFailedAllocation,
    AssistantInfo, ProctorAssignmentInsert, Transaction, TransactionInfo,
};
use std::collections::HashMap;

fn calculate_workload_hours(start_time: &str, end_time: &str) -> i32 {
    let start_parts: Vec<&str> = start_time.split(':').collect();
    let end_parts: Vec<&str> = end_time.split(':').collect();

    if start_parts.len() != 2 || end_parts.len() != 2 {
        return 1;
    }

    let start_hour: i32 = start_parts[0].parse().unwrap_or(0);
    let start_min: i32 = start_parts[1].parse().unwrap_or(0);
    let end_hour: i32 = end_parts[0].parse().unwrap_or(0);
    let end_min: i32 = end_parts[1].parse().unwrap_or(0);

    let total_minutes = (end_hour * 60 + end_min) - (start_hour * 60 + start_min);
    let hours = (total_minutes as f32 / 60.0).ceil() as i32;

    hours.max(1)
}

fn get_subject_prefix(subject_code: &str) -> String {
    let letters: String = subject_code.chars().filter(|c| c.is_alphabetic()).take(4).collect();
    let digits: String = subject_code.chars().filter(|c| c.is_numeric()).take(4).collect();
    format!("{}{}", letters, digits)
}

fn times_overlap(start1: &str, end1: &str, start2: &str, end2: &str) -> bool {
    start1 < end2 && start2 < end1
}

#[tauri::command]
pub async fn get_confirmed_transactions() -> Result<Vec<TransactionInfo>, String> {
    let supabase_client = SupabaseClient::new();

    let transactions: Vec<Transaction> = supabase_client
        .get(
            "transactions",
            Some("status=eq.scheduled&order=exam_date.asc"),
        )
        .await?;

    let result = transactions
        .into_iter()
        .map(|t| TransactionInfo {
            id: t.id.unwrap_or(0),
            subject_code: t.subject_code,
            subject_name: t.subject_name,
            class_codes: t.class_codes,
            exam_date: t.exam_date,
            start_time: t.start_time,
            end_time: t.end_time,
            room_number: t.room_number,
            campus: t.campus,
        })
        .collect();

    Ok(result)
}

#[tauri::command]
pub async fn allocate_assistants_to_transactions(
    transaction_ids: Vec<i64>,
    assistant_nims: Vec<String>,
) -> Result<AssistantAllocationResponse, String> {
    let graphql_client = GraphQLClient::new();
    let supabase_client = SupabaseClient::new();

    let mut transactions = Vec::new();
    for tid in &transaction_ids {
        let filter = format!("id=eq.{}", tid);
        let txs: Vec<Transaction> = supabase_client
            .get("transactions", Some(&filter))
            .await?;

        if let Some(tx) = txs.first() {
            transactions.push(TransactionInfo {
                id: tx.id.unwrap_or(0),
                subject_code: tx.subject_code.clone(),
                subject_name: tx.subject_name.clone(),
                class_codes: tx.class_codes.clone(),
                exam_date: tx.exam_date.clone(),
                start_time: tx.start_time.clone(),
                end_time: tx.end_time.clone(),
                room_number: tx.room_number.clone(),
                campus: tx.campus.clone(),
            });
        }
    }

    let mut assistants = HashMap::new();
    for nim in &assistant_nims {
        if let Some(user) = graphql_client.get_user_by_nim(nim).await? {
            let initial = user.initial.unwrap_or_default();
            let generation = if initial.len() >= 4 {
                initial.chars().skip(2).collect()
            } else {
                String::new()
            };
            assistants.insert(
                nim.clone(),
                AssistantInfo {
                    nim: nim.clone(),
                    name: user.name,
                    initial: initial.clone(),
                    generation,
                },
            );
        }
    }

    let mut workload_map: HashMap<String, i32> = HashMap::new();
    for nim in &assistant_nims {
        let filter = format!("assistant_nim=eq.{}", nim);
        let assignments: Vec<serde_json::Value> = supabase_client
            .get("proctor_assignments", Some(&filter))
            .await
            .unwrap_or_default();

        let total_workload: i32 = assignments
            .iter()
            .filter_map(|a| a["workload_hours"].as_i64())
            .map(|h| h as i32)
            .sum();

        workload_map.insert(nim.clone(), total_workload);
    }

    let mut sorted_assistants: Vec<String> = assistant_nims.clone();
    sorted_assistants.sort_by(|a, b| {
        let wa = workload_map.get(a).unwrap_or(&0);
        let wb = workload_map.get(b).unwrap_or(&0);
        wa.cmp(wb)
    });

    let mut successful = Vec::new();
    let mut failed = Vec::new();

    for transaction in &transactions {
        let workload_hours = calculate_workload_hours(&transaction.start_time, &transaction.end_time);
        let subject_prefix = get_subject_prefix(&transaction.subject_code);

        let mut allocated = false;

        let assistants_to_try = sorted_assistants.clone();

        for nim in &assistants_to_try {
            let assistant = match assistants.get(nim) {
                Some(a) => a,
                None => continue,
            };

            let filter = format!(
                "transaction_id=eq.{}&nim=eq.{}",
                transaction.id, nim
            );
            let student_in_exam: Vec<serde_json::Value> = supabase_client
                .get("student_transactions", Some(&filter))
                .await
                .unwrap_or_default();

            if !student_in_exam.is_empty() {
                failed.push(AssistantFailedAllocation {
                    transaction_id: transaction.id,
                    subject_code: transaction.subject_code.clone(),
                    assistant_nim: nim.clone(),
                    assistant_name: assistant.name.clone(),
                    reason: "Assistant is allocated as a student in this exam".to_string(),
                });
                continue;
            }

            let filter = format!("assistant_nim=eq.{}", nim);
            let existing_assignments: Vec<serde_json::Value> = supabase_client
                .get("proctor_assignments", Some(&filter))
                .await
                .unwrap_or_default();

            let mut has_same_subject_prefix = false;
            for assignment in &existing_assignments {
                if let Some(tx_id) = assignment["transaction_id"].as_i64() {
                    let filter = format!("id=eq.{}", tx_id);
                    let txs: Vec<Transaction> = supabase_client
                        .get("transactions", Some(&filter))
                        .await
                        .unwrap_or_default();

                    if let Some(tx) = txs.first() {
                        let existing_prefix = get_subject_prefix(&tx.subject_code);
                        if existing_prefix == subject_prefix {
                            has_same_subject_prefix = true;
                            break;
                        }
                    }
                }
            }

            if has_same_subject_prefix {
                failed.push(AssistantFailedAllocation {
                    transaction_id: transaction.id,
                    subject_code: transaction.subject_code.clone(),
                    assistant_nim: nim.clone(),
                    assistant_name: assistant.name.clone(),
                    reason: format!("Already proctoring exam with subject prefix {}", subject_prefix),
                });
                continue;
            }

            let mut has_schedule_clash = false;
            for assignment in &existing_assignments {
                if let Some(tx_id) = assignment["transaction_id"].as_i64() {
                    let filter = format!("id=eq.{}", tx_id);
                    let txs: Vec<Transaction> = supabase_client
                        .get("transactions", Some(&filter))
                        .await
                        .unwrap_or_default();

                    if let Some(tx) = txs.first() {
                        if tx.exam_date == transaction.exam_date {
                            if times_overlap(
                                &tx.start_time,
                                &tx.end_time,
                                &transaction.start_time,
                                &transaction.end_time,
                            ) {
                                has_schedule_clash = true;
                                break;
                            }
                        }
                    }
                }
            }

            if has_schedule_clash {
                failed.push(AssistantFailedAllocation {
                    transaction_id: transaction.id,
                    subject_code: transaction.subject_code.clone(),
                    assistant_nim: nim.clone(),
                    assistant_name: assistant.name.clone(),
                    reason: "Schedule clash with another proctoring assignment".to_string(),
                });
                continue;
            }

            let filter = format!(
                "transaction_id=eq.{}&assistant_nim=eq.{}",
                transaction.id, nim
            );
            let already_assigned: Vec<serde_json::Value> = supabase_client
                .get("proctor_assignments", Some(&filter))
                .await
                .unwrap_or_default();

            if !already_assigned.is_empty() {
                failed.push(AssistantFailedAllocation {
                    transaction_id: transaction.id,
                    subject_code: transaction.subject_code.clone(),
                    assistant_nim: nim.clone(),
                    assistant_name: assistant.name.clone(),
                    reason: "Already assigned to this transaction".to_string(),
                });
                continue;
            }

            let current_workload = *workload_map.get(nim).unwrap_or(&0);
            let new_workload = current_workload + workload_hours;
            workload_map.insert(nim.clone(), new_workload);

            successful.push(AssistantAllocationResult {
                transaction_id: transaction.id,
                subject_code: transaction.subject_code.clone(),
                subject_name: transaction.subject_name.clone(),
                exam_date: transaction.exam_date.clone(),
                start_time: transaction.start_time.clone(),
                end_time: transaction.end_time.clone(),
                assistant_nim: nim.clone(),
                assistant_name: assistant.name.clone(),
                assistant_initial: assistant.initial.clone(),
                workload_hours,
                current_total_workload: new_workload,
            });

            allocated = true;

            sorted_assistants.sort_by(|a, b| {
                let wa = workload_map.get(a).unwrap_or(&0);
                let wb = workload_map.get(b).unwrap_or(&0);
                wa.cmp(wb)
            });

            break;
        }

        if !allocated {
            failed.push(AssistantFailedAllocation {
                transaction_id: transaction.id,
                subject_code: transaction.subject_code.clone(),
                assistant_nim: "N/A".to_string(),
                assistant_name: "N/A".to_string(),
                reason: "No available assistant meets all constraints".to_string(),
            });
        }
    }

    Ok(AssistantAllocationResponse {
        successful,
        failed,
    })
}

#[tauri::command]
pub async fn confirm_assistant_allocations(
    allocations: Vec<AssistantAllocationResult>,
) -> Result<usize, String> {
    let supabase_client = SupabaseClient::new();

    for allocation in &allocations {
        let generation = if allocation.assistant_initial.len() >= 4 {
            allocation.assistant_initial.chars().skip(2).collect::<String>()
        } else {
            String::new()
        };

        let assignment = ProctorAssignmentInsert {
            transaction_id: allocation.transaction_id,
            assistant_nim: allocation.assistant_nim.clone(),
            assistant_initial: allocation.assistant_initial.clone(),
            assistant_generation: generation,
            workload_hours: allocation.workload_hours,
            assigned_by_nim: "COORDINATOR".to_string(),
            status: "assigned".to_string(),
        };

        supabase_client
            .insert("proctor_assignments", &assignment)
            .await?;

        let schedule_data = serde_json::json!({
            "assistant_initial": allocation.assistant_initial,
            "transaction_id": allocation.transaction_id,
            "exam_date": allocation.exam_date,
            "start_time": allocation.start_time,
            "end_time": allocation.end_time,
            "subject_code": allocation.subject_code,
            "schedule_type": "proctoring"
        });

        supabase_client
            .insert("assistant_schedules", &schedule_data)
            .await?;
    }

    Ok(allocations.len())
}
