use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ExamScheduleInsert {
    pub subject_code: String,
    pub subject_name: String,
    pub class_code: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: Option<String>,
    pub created_by_initial: String,
}

#[derive(Serialize, Deserialize)]
pub struct ExamScheduleUpdate {
    pub subject_code: String,
    pub subject_name: String,
    pub class_code: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: Option<String>,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct ExamSchedule {
    pub id: Option<i64>,
    pub subject_code: String,
    pub subject_name: String,
    pub class_code: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: Option<String>,
    pub created_by_initial: String,
    pub created_at: Option<String>,
}

// ========== Transaction System Types ==========

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Transaction {
    pub id: Option<i64>,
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
    pub created_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TransactionInsert {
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
}

// Transaction info for assistant scheduler
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct TransactionInfo {
    pub id: i64,
    pub subject_code: String,
    pub subject_name: String,
    pub class_codes: Vec<String>,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub room_number: String,
    pub campus: String,
}

#[allow(dead_code)]
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StudentTransaction {
    pub id: Option<i64>,
    pub transaction_id: i64,
    pub nim: String,
    pub seat_number: String,
    pub status: String,
    pub assigned_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StudentTransactionInsert {
    pub transaction_id: i64,
    pub nim: String,
    pub seat_number: String,
    pub status: String,
}

#[allow(dead_code)]
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ProctorAssignment {
    pub id: Option<i64>,
    pub transaction_id: i64,
    pub assistant_nim: String,
    pub assistant_initial: String,
    pub assistant_generation: String,
    pub workload_hours: i32,
    pub assigned_by_nim: String,
    pub assigned_at: Option<String>,
    pub status: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ProctorAssignmentInsert {
    pub transaction_id: i64,
    pub assistant_nim: String,
    pub assistant_initial: String,
    pub assistant_generation: String,
    pub workload_hours: i32,
    pub assigned_by_nim: String,
    pub status: String,
}

// Assistant info for scheduler
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct AssistantInfo {
    pub nim: String,
    pub name: String,
    pub initial: String,
    pub generation: String,
}

// ========== Allocation Result Types ==========

// Student allocation results (for ExamScheduler)
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StudentAllocationResult {
    pub successful: Vec<StudentAllocation>,
    pub failed: Vec<StudentFailedAllocation>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StudentAllocation {
    pub nim: String,
    pub name: String,
    pub seat_number: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct StudentFailedAllocation {
    pub nim: String,
    pub name: String,
    pub reason: String,
}

// Assistant allocation results (for AssistantScheduler)
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct AssistantAllocationResult {
    pub transaction_id: i64,
    pub subject_code: String,
    pub subject_name: String,
    pub exam_date: String,
    pub start_time: String,
    pub end_time: String,
    pub assistant_nim: String,
    pub assistant_name: String,
    pub assistant_initial: String,
    pub workload_hours: i32,
    pub current_total_workload: i32,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct AssistantFailedAllocation {
    pub transaction_id: i64,
    pub subject_code: String,
    pub assistant_nim: String,
    pub assistant_name: String,
    pub reason: String,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct AssistantAllocationResponse {
    pub successful: Vec<AssistantAllocationResult>,
    pub failed: Vec<AssistantFailedAllocation>,
}

// ========== Users Table Types ==========

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct User {
    pub id: Option<i64>,
    pub bn_number: String,
    pub name: String,
    pub major: String,
    pub initial: Option<String>,
    pub nim: String,
    pub role: String,
    pub hashed_password: String,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct UserInsert {
    pub bn_number: String,
    pub name: String,
    pub major: String,
    pub initial: Option<String>,
    pub nim: String,
    pub role: String,
    pub hashed_password: String,
}

