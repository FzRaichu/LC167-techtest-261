use crate::graphql::{client::graphql_post, queries, types};
use serde_json::json;

pub async fn fetch_all_users() -> Result<Vec<types::User>, String> {
    let vars = json!({});
    let data: types::AllUserResponse =
        graphql_post(queries::GET_ALL_USER, vars).await?;
    Ok(data.get_all_user)
}