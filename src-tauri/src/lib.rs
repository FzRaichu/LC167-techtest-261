// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
pub mod graphql;
pub mod services;
pub mod state;
mod supabase;
mod commands;
// mod db;  // Commented out - using Supabase REST API instead


use services::users_services;
use tauri::{generate_context, generate_handler, Builder};

#[tauri::command]
async fn get_all_user() -> Result<Vec<graphql::types::User>, String> {
    users_services::fetch_all_users().await
}



use services::login_service;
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


use commands::exam_schedule::*;
use commands::graphql::*;
use commands::student_transaction::*;
use commands::users::*;
use commands::assistant_schedule::*;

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
            create_exam_schedule,
            get_all_exam_schedules,
            update_exam_schedule,
            delete_exam_schedule,
            gql_get_all_subject,
            gql_get_class_by_subject,
            gql_get_all_room,
            create_student_transaction,
            confirm_student_transaction,
            seed_users_from_graphql,
            get_user_profile,
            update_user_password,
            verify_user_password_local,
            get_confirmed_transactions,
            allocate_assistants_to_transactions,
            confirm_assistant_allocations
        ])
        .run(generate_context!())
        .expect("error while running tauri application");
}