use crate::graphql::{client::graphql_post, queries, types};
use serde_json::json;

pub async fn login(username: String, password: String)
    -> Result<types::User, String>
{
    if let Ok(user_data) = graphql_post::<types::UserData>(
        queries::GET_USER_BY_NIM,
        json!({ "nim": username })
    ).await 
    {
        if let Some(user) = user_data.get_user_by_nim {
            let pass = graphql_post::<types::PasswordNIM>(
                queries::GET_PASSWORD_BY_NIM,
                json!({ "nim": username })
            ).await?;

            if pass.get_password_by_nim == password {
                return Ok(user);
            } else {
                return Err("Incorrect password".into());
            }
        }
    }
    let username_upper = username.to_uppercase();
    if let Ok(user_data) = graphql_post::<types::UserData>(
        queries::GET_USER_BY_INITIAL,
        json!({ "initial": username_upper })
    ).await
    {
        if let Some(user) = user_data.get_user_by_initial{
            let pass = graphql_post::<types::PasswordInitial>(
                queries::GET_PASSWORD_BY_INITIAL,
                json!({ "initial": username_upper })
            ).await?;

            if pass.get_password_by_initial == password {
                return Ok(user);
            } else {
                return Err("Incorrect password".into());
            }
        }
    }

    Err("User not found".into())
}