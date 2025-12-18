use crate::graphql::types::User;
use crate::services::{login_service, users_services, refresh_service};
use crate::state::user_state::{UserState, SessionUser};
use tauri::State;

#[tauri::command]
pub async fn get_all_user() -> Result<Vec<User>, String> {
    users_services::fetch_all_users().await
}

#[tauri::command]
pub async fn login(
    username: String, 
    password: String,
    app_state: State<'_, UserState>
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
pub fn get_current_user(
    app_state: State<'_, UserState>
) -> Option<SessionUser> {
    app_state.get_user()
}

#[tauri::command]
pub fn logout(
    app_state: State<'_, UserState>
) {
    app_state.clear_user();
}

#[tauri::command]
pub async fn refresh_transaction_statuses() -> Result<(), String> {
    refresh_service::refresh_transaction_statuses().await
}

#[tauri::command]
pub async fn refresh_single_transaction(transaction_id: i64) -> Result<String, String> {
    refresh_service::refresh_single_transaction_status(transaction_id).await
}
