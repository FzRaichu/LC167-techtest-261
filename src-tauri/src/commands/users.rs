use crate::graphql::client::GraphQLClient;
use crate::supabase::client::SupabaseClient;
use crate::supabase::types::UserInsert;
use tauri::State;
use std::sync::Mutex;
use argon2::{
    password_hash::{
        rand_core::OsRng,
        PasswordHash, PasswordHasher, PasswordVerifier, SaltString
    },
    Argon2
};

#[derive(serde::Serialize, serde::Deserialize)]
pub struct SeedResponse {
    pub inserted: usize,
    pub skipped: usize,
    pub errors: Vec<String>,
}

fn hash_password(password: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    
    argon2
        .hash_password(password.as_bytes(), &salt)
        .map(|hash| hash.to_string())
        .map_err(|e| format!("Failed to hash password: {}", e))
}

pub fn verify_password(password: &str, hash: &str) -> Result<bool, String> {
    let parsed_hash = PasswordHash::new(hash)
        .map_err(|e| format!("Failed to parse hash: {}", e))?;
    
    let argon2 = Argon2::default();
    
    Ok(argon2.verify_password(password.as_bytes(), &parsed_hash).is_ok())
}
#[tauri::command]
pub async fn seed_users_from_graphql(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
) -> Result<SeedResponse, String> {
    let graphql_client = GraphQLClient::new();

    let users = graphql_client.get_all_users().await?;

    let mut inserted = 0;
    let mut skipped = 0;
    let mut errors = Vec::new();

    for user in users {
        let plain_password = match graphql_client.get_password_by_nim(&user.nim).await {
            Ok(pwd) => pwd,
            Err(e) => {
                errors.push(format!("Failed to get password for {}: {}", user.nim, e));
                continue;
            }
        };

        let hashed_password = match hash_password(&plain_password) {
            Ok(hash) => hash,
            Err(e) => {
                errors.push(format!("Failed to hash password for {}: {}", user.nim, e));
                continue;
            }
        };

        let user_insert = UserInsert {
            bn_number: user.bn_number.clone(),
            name: user.name.clone(),
            major: user.major.clone(),
            initial: user.initial.clone(),
            nim: user.nim.clone(),
            role: user.role.clone(),
            hashed_password,
        };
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

#[tauri::command]
pub async fn update_user_password(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
    new_password: String,
) -> Result<(), String> {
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

    let supabase = supabase_client.lock().unwrap().clone();
    supabase
        .update("users", &format!("nim=eq.{}", nim), &update_data)
        .await
}

#[tauri::command]
pub async fn verify_user_password_local(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
    password: String,
) -> Result<bool, String> {
    let supabase = supabase_client.lock().unwrap().clone();
    let users: Vec<crate::supabase::types::User> = supabase
        .get("users", Some(&format!("nim=eq.{}", nim)))
        .await?;

    let user = users.into_iter().next().ok_or_else(|| "User not found".to_string())?;

    verify_password(&password, &user.hashed_password)
}

#[tauri::command]
pub async fn get_users_from_db(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
) -> Result<Vec<crate::supabase::types::User>, String> {
    let supabase = supabase_client.lock().unwrap().clone();
    let users: Vec<crate::supabase::types::User> = supabase
        .get("users", None)
        .await?;

    Ok(users)
}

#[tauri::command]
pub async fn get_role_by_nim(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
) -> Result<String, String> {
    let supabase = supabase_client.lock().unwrap().clone();
    let users: Vec<crate::supabase::types::User> = supabase
        .get("users", Some(&format!("nim=eq.{}", nim)))
        .await?;

    let user = users.into_iter().next().ok_or_else(|| "User not found".to_string())?;

    Ok(user.role)
}

#[tauri::command]
pub async fn update_user_role(
    supabase_client: State<'_, Mutex<SupabaseClient>>,
    nim: String,
    new_role: String,
) -> Result<(), String> {
    let valid_roles = vec![
        "Exam Coordinator",
        "Subject Development",
        "Assistant",
        "Student",
    ];

    if new_role.trim().is_empty() {
        return Err("Role cannot be empty".to_string());
    }

    if !valid_roles.contains(&new_role.as_str()) {
        return Err(format!("Invalid role. Must be one of: {}", valid_roles.join(", ")));
    }

    #[derive(serde::Serialize)]
    struct RoleUpdate {
        role: String,
        updated_at: String,
    }

    let update_data = RoleUpdate {
        role: new_role,
        updated_at: chrono::Utc::now().to_rfc3339(),
    };

    let supabase = supabase_client.lock().unwrap().clone();
    supabase
        .update("users", &format!("nim=eq.{}", nim), &update_data)
        .await
}
