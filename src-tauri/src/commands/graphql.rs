use crate::graphql::client::GraphQLClient;
use tauri::command;

#[command]
pub async fn gql_get_all_subject() -> Result<serde_json::Value, String> {
    let client = GraphQLClient::new();
    let res = client.get_all_subjects().await?;
    Ok(serde_json::json!(res))
}

#[command]
pub async fn gql_get_class_by_subject(subject_code: String) -> Result<Vec<String>, String> {
    let client = GraphQLClient::new();
    let res = client.get_class_codes_by_subject(&subject_code).await?;
    Ok(res)
}

#[command]
pub async fn gql_get_all_room() -> Result<serde_json::Value, String> {
    let client = GraphQLClient::new();
    let res = client.get_all_rooms().await?;
    Ok(serde_json::json!(res))
}
