// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
pub mod graphql;
pub mod services;
pub mod state;
pub mod cache;
mod supabase;
mod commands;

use tauri::{generate_context, generate_handler, Builder};
use std::sync::Mutex;
use supabase::client::SupabaseClient;
use state::user_state::UserState;

// Import all commands from their respective modules
use commands::auth::*;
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