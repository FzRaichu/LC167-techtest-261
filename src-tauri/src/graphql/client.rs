use serde::de::DeserializeOwned;
use serde_json::json;

const GRAPHQL_URL: &str = "https://academic-slc.apps.binus.ac.id/Technical-Test-241/query";

#[derive(Debug, serde::Deserialize)]
struct GraphQlError {
    message: String,
}

#[derive(Debug, serde::Deserialize)]
struct GraphQlResponse<T> {
    data: Option<T>,
    errors: Option<Vec<GraphQlError>>,
}

pub async fn graphql_post<T>(
    query: &str,
    variables: serde_json::Value,
) -> Result<T, String>
where
    T: DeserializeOwned,
{
    let client = reqwest::Client::new();

    let body = json!({
        "query": query,
        "variables": variables
    });

    let resp = client
        .post(GRAPHQL_URL)
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Network error: {e}"))?;

    let text = resp
        .text()
        .await
        .map_err(|e| format!("Error reading body: {e}"))?;

    let json: GraphQlResponse<T> =
        serde_json::from_str(&text)
            .map_err(|e| format!("JSON decode error: {e}, BODY was: {}", text))?;

    if let Some(errors) = json.errors {
        return Err(format!("GraphQL returned errors: {:?}", errors));
    }

    json.data.ok_or_else(|| "GraphQL returned no data".to_string())
}