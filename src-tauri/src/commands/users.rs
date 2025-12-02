use crate::graphql::client::GraphQLClient;
use crate::supabase::client::SupabaseClient;
use crate::supabase::types::UserInsert;
use tauri::State;
use std::sync::Mutex;
use bcrypt::{hash, verify, DEFAULT_COST};

#[derive(serde::Serialize, serde::Deserialize)]
pub struct SeedResponse {
    pub inserted: usize,
    pub skipped: usize,
    pub errors: Vec<String>,
}

/// Hash password using bcrypt with SALT
/// Cost: 12 (DEFAULT_COST, recommended for production)
/// Returns bcrypt hash string with embedded salt
fn hash_password(password: &str) -> Result<String, String> {
    hash(password, DEFAULT_COST)
        .map_err(|e| format!("Failed to hash password: {}", e))
}

/// Verify password against bcrypt hash
pub fn verify_password(password: &str, hash: &str) -> Result<bool, String> {
    verify(password, hash)
        .map_err(|e| format!("Failed to verify password: {}", e))
}

/// Seeds the users table from GraphQL getAllUser and getPasswordByNIM
/// Hashes passwords using bcrypt with SALT in Rust backend
/// 
/// Returns count of inserted users, skipped duplicates, and any errors
#[tauri::command]
pub async fn seed_users_from_graphql(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
) -> Result<SeedResponse, String> {
    let graphql_client = GraphQLClient::new();

    // 1. Fetch all users from GraphQL
    let users = graphql_client.get_all_users().await?;

    let mut inserted = 0;
    let mut skipped = 0;
    let mut errors = Vec::new();

    // 2. For each user, get password from GraphQL and hash it
    for user in users {
        // Get password from GraphQL getPasswordByNIM
        let plain_password = match graphql_client.get_password_by_nim(&user.nim).await {
            Ok(pwd) => pwd,
            Err(e) => {
                errors.push(format!("Failed to get password for {}: {}", user.nim, e));
                continue;
            }
        };

        // Hash password using bcrypt with SALT
        let hashed_password = match hash_password(&plain_password) {
            Ok(hash) => hash,
            Err(e) => {
                errors.push(format!("Failed to hash password for {}: {}", user.nim, e));
                continue;
            }
        };

        // Create user insert object
        let user_insert = UserInsert {
            bn_number: user.bn_number.clone(),
            name: user.name.clone(),
            major: user.major.clone(),
            initial: user.initial.clone(),
            nim: user.nim.clone(),
            role: user.role.clone(),
            hashed_password,
        };

        // Insert into Supabase (clone to avoid holding lock across await)
        let supabase = supabase_client.lock().unwrap().clone();
        let result = supabase.insert("users", &user_insert).await;

        match result {
            Ok(_) => inserted += 1,
            Err(e) => {
                if e.contains("duplicate") || e.contains("unique") {
                    skipped += 1;
                } else {
                    errors.push(format!("Failed to insert {}: {}", user.nim, e));
                }
            }
        }
    }

    Ok(SeedResponse {
        inserted,
        skipped,
        errors,
    })
}

/// Get user profile by NIM from Supabase
#[tauri::command]
pub async fn get_user_profile(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
) -> Result<crate::supabase::types::User, String> {
    let supabase = supabase_client.lock().unwrap().clone();
    let users: Vec<crate::supabase::types::User> = supabase
        .get("users", Some(&format!("nim=eq.{}", nim)))
        .await?;

    users.into_iter().next().ok_or_else(|| "User not found".to_string())
}

/// Update user password with new bcrypt hash
#[tauri::command]
pub async fn update_user_password(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
    new_password: String,
) -> Result<(), String> {
    // Hash the new password
    let hashed_password = hash_password(&new_password)?;

    #[derive(serde::Serialize)]
    struct PasswordUpdate {
        hashed_password: String,
        updated_at: String,
    }

    let update_data = PasswordUpdate {
        hashed_password,
        updated_at: chrono::Utc::now().to_rfc3339(),
    };

    // Update in database (clone to avoid holding lock across await)
    let supabase = supabase_client.lock().unwrap().clone();
    supabase
        .update("users", &format!("nim=eq.{}", nim), &update_data)
        .await
}

/// Verify user password (for profile changes, not login)
/// Login still uses GraphQL as per requirement
#[tauri::command]
pub async fn verify_user_password_local(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
    password: String,
) -> Result<bool, String> {
    // Get user from database (clone to avoid holding lock across await)
    let supabase = supabase_client.lock().unwrap().clone();
    let users: Vec<crate::supabase::types::User> = supabase
        .get("users", Some(&format!("nim=eq.{}", nim)))
        .await?;

    let user = users.into_iter().next().ok_or_else(|| "User not found".to_string())?;

    // Verify password using bcrypt
    verify_password(&password, &user.hashed_password)
}
