use crate::graphql::types;
use crate::supabase::client::SupabaseClient;
use crate::services::users_services::verify_password;

pub async fn login(username: String, password: String) -> Result<types::User, String> {
    let supabase_client = SupabaseClient::new();

    let users: Vec<crate::supabase::types::User> = supabase_client
        .get("users", Some(&format!("nim=eq.{}", username)))
        .await
        .ok()
        .unwrap_or_default();
    
    if let Some(user) = users.first() {
        if verify_password(&password, &user.hashed_password)? {
            return Ok(types::User {
                bn_number: user.bn_number.clone(),
                name: user.name.clone(),
                major: user.major.clone(),
                initial: user.initial.clone(),
                nim: user.nim.clone(),
                role: user.role.clone(),
            });
        } else {
            return Err("Incorrect password".into());
        }
    }

    let username_upper = username.to_uppercase();
    let initial_users: Vec<crate::supabase::types::User> = supabase_client
        .get("users", Some(&format!("initial=eq.{}", username_upper)))
        .await
        .ok()
        .unwrap_or_default();
    
    if let Some(user) = initial_users.first() {
        if verify_password(&password, &user.hashed_password)? {
            return Ok(types::User {
                bn_number: user.bn_number.clone(),
                name: user.name.clone(),
                major: user.major.clone(),
                initial: user.initial.clone(),
                nim: user.nim.clone(),
                role: user.role.clone(),
            });
        } else {
            return Err("Incorrect password".into());
        }
    }

    Err("User not found".into())
}