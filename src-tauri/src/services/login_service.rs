use crate::graphql::{client::GraphQLClient, types};

pub async fn login(username: String, password: String) -> Result<types::User, String> {
    let client = GraphQLClient::new();

    // Try login with NIM
    if let Ok(Some(user)) = client.get_user_by_nim(&username).await {
        let stored_password = client.get_password_by_nim(&username).await?;
        
        if stored_password == password {
            return Ok(user);
        } else {
            return Err("Incorrect password".into());
        }
    }

    // Try login with Initial (case-insensitive)
    let username_upper = username.to_uppercase();
    if let Ok(Some(user)) = client.get_user_by_initial(&username_upper).await {
        let stored_password = client.get_password_by_initial(&username_upper).await?;
        
        if stored_password == password {
            return Ok(user);
        } else {
            return Err("Incorrect password".into());
        }
    }

    Err("User not found".into())
}