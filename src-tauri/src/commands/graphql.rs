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

#[command]
pub async fn gql_get_subject_by_code(subject_code: String) -> Result<serde_json::Value, String> {
    let client = GraphQLClient::new();
    let res = client.get_subject_by_code(&subject_code).await?;
    Ok(serde_json::json!(res))
}

#[command]
pub async fn gql_get_subject_by_name(subject_name: String) -> Result<serde_json::Value, String> {
    let client = GraphQLClient::new();
    let res = client.get_subject_by_name(&subject_name).await?;
    Ok(serde_json::json!(res))
}
