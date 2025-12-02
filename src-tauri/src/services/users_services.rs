use crate::graphql::{client::GraphQLClient, types};

pub async fn fetch_all_users() -> Result<Vec<types::User>, String> {
    let client = GraphQLClient::new();
    client.get_all_users().await
}