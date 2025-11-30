// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
pub mod graphql;
pub mod services;
pub mod state;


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


#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    Builder::default()
        .plugin(tauri_plugin_opener::init())
        .manage(UserState::default())
        .invoke_handler(generate_handler![
            get_all_user,
            login,
            get_current_user,
            logout
        ])
        .run(generate_context!())
        .expect("error while running tauri application");
}