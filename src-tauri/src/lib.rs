// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
pub mod graphql;
pub mod services;
pub mod state;
mod supabase;
mod commands;


use services::users_services;
use tauri::{generate_context, generate_handler, Builder};

#[tauri::command]
async fn get_all_user() -> Result<Vec<graphql::types::User>, String> {
    users_services::fetch_all_users().await
}


use services::login_service;
use services::refresh_service;
use graphql::types::User;
use state::user_state::{UserState, SessionUser};

#[tauri::command]
async fn login(
    username: String, 
    password: String,
    app_state: tauri::State<'_, UserState>
) -> Result<User, String> {
    let user = login_service::login(username, password).await?;
    
    let session_user = SessionUser {
        bn_number: user.bn_number.clone(),
        name: user.name.clone(),
        major: user.major.clone(),
        initial: user.initial.clone(),
        nim: user.nim.clone(),
        role: user.role.clone(),
    };
    app_state.set_user(session_user);
    
    Ok(user)
}


#[tauri::command]
fn get_current_user(
    app_state: tauri::State<'_, UserState>
) -> Option<SessionUser> {
    app_state.get_user()
}
#[tauri::command]
fn logout(
    app_state: tauri::State<'_, UserState>
) {
    app_state.clear_user();
}

#[tauri::command]
async fn refresh_transaction_statuses() -> Result<(), String> {
    refresh_service::refresh_transaction_statuses().await
}

#[tauri::command]
async fn refresh_single_transaction(transaction_id: i64) -> Result<String, String> {
    refresh_service::refresh_single_transaction_status(transaction_id).await
}


use commands::graphql::*;
use commands::student_scheduler::*;
use commands::student_home::*;
use commands::users::*;
use commands::assistant_scheduler::*;
use commands::proctoring_schedule::*;
use commands::transaction_detail::*;
use commands::assistant_transaction::*;
use commands::view_transactions::*;
use commands::view_schedule::*;
use commands::room_management::*;
use commands::report_management::*;

use std::sync::Mutex;
use supabase::client::SupabaseClient;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(UserState::default())
        .manage(Mutex::new(SupabaseClient::new()))
        .invoke_handler(generate_handler![
            get_all_user,
            login,
            get_current_user,
            logout,
            refresh_transaction_statuses,
            refresh_single_transaction,
            gql_get_all_subject,
            gql_get_class_by_subject,
            gql_get_all_room,
            gql_get_subject_by_code,
            gql_get_subject_by_name,
            create_student_transaction,
            confirm_student_transaction,
            get_student_transactions,
            check_ongoing_exam,
            upload_student_answer,
            download_student_answer,
            finalize_student_answer,
            seed_users_from_graphql,
            get_user_profile,
            update_user_password,
            verify_user_password_local,
            get_confirmed_transactions,
            allocate_assistants_to_transactions,
            confirm_assistant_allocations,
            get_proctoring_schedules,
            get_users_from_db,
            get_role_by_nim,
            update_user_role,
            get_transaction_detail,
            upload_case_file,
            download_case_file,
            get_assistant_transaction_detail,
            check_transaction_ongoing,
            get_students_in_transaction,
            change_student_seat,
            add_time_extension_student,
            add_time_extension_class,
            mark_student_cheating,
            manual_upload_answer,
            download_student_answer_by_assistant,
            add_transaction_note,
            verify_transaction,
            get_all_transactions,
            get_assistant_schedules,
            get_student_schedules,
            get_room_transactions_by_date,
            get_all_room_numbers,
            get_transactions_with_reports,
            get_transaction_reports
        ])
        .run(generate_context!())
        .expect("error while running tauri application");
}