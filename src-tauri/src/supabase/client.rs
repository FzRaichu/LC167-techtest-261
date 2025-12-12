use reqwest::Client;
use std::env;

#[derive(Clone)]
pub struct SupabaseClient {
    pub client: Client,
    pub url: String,
    pub anon_key: String,
    pub service_role_key: String,
}

impl SupabaseClient{
    pub fn new() -> Self{
        dotenvy::dotenv().ok();

        let url = env::var("SUPABASE_URL").expect("SUPABASE_URL must be set");
        // println!("Loaded SUPABASE_URL: {}", url);
        let anon_key = env::var("SUPABASE_ANON_KEY").expect("SUPABASE_ANON_KEY must be set");
        let service_role_key = env::var("SUPABASE_SERVICE_ROLE_KEY").expect("SUPABASE_SERVICE_ROLE_KEY must be set");
        // println!("SERVICE ROLE KEY = {}", service_role_key);

        Self{
            client: Client::new(),
            url,
            anon_key,
            service_role_key,
        }
    }

    pub async fn get<T: serde::de::DeserializeOwned>(&self, table:&str, filter: Option<&str>) -> Result<Vec<T>, String>{
        let mut request_url = format!("{}/rest/v1/{}?", self.url, table);
        if let Some(f) = filter{
            request_url = format!("{}&{}", request_url, f);
        }

        let response = self.client
            .get(&request_url)
            .header("apikey", &self.anon_key)
            .header("Authorization", format!("Bearer {}", &self.anon_key))
            .header("Accept", "application/json")
            .send()
            .await
            .map_err(|e| format!("Network error: {e}"))?;

        response.json::<Vec<T>>()
            .await
            .map_err(|e| format!("JSON decode error: {e}"))
    }

    pub async fn insert<T: serde::Serialize>(&self, table:&str, data: &T) -> Result<(), String>{
        let request_url = format!("{}/rest/v1/{}", self.url, table);

        self.client
            .post(&request_url)
            .header("apikey", &self.service_role_key)
            .header("Authorization", format!("Bearer {}", &self.service_role_key))
            .header("Content-Type", "application/json")
            .json(&data)
            .send()
            .await
            .map_err(|e| format!("Network error: {e}"))?;
        // let body_json = serde_json::to_string(&data).unwrap();
        // println!("=== INSERT DEBUG ===");
        // println!("URL = {}", request_url);
        // println!("BODY = {}", body_json);

        // let response = self
        //     .client
        //     .post(&request_url)
        //     .header("apikey", &self.service_role_key)
        //     .header("Authorization", format!("Bearer {}", &self.service_role_key))
        //     .header("Content-Type", "application/json")
        //     .header("Prefer", "return=minimal")
        //     .body(body_json)
        //     .send()
        //     .await
        //     .map_err(|e| e.to_string())?;

        // println!("STATUS = {}", response.status());
        // let text = response.text().await.unwrap_or_default();
        // println!("SUPABASE RESPONSE = {}", text);

        Ok(())
    }

    pub async fn update<T: serde::Serialize>(&self, table:&str, filter: &str, data: &T) -> Result<(), String>{
        let request_url = format!("{}/rest/v1/{}?{}", self.url, table, filter);

        self.client
            .patch(&request_url)
            .header("apikey", &self.service_role_key)
            .header("Authorization", format!("Bearer {}", &self.service_role_key))
            .header("Content-Type", "application/json")
            .json(&data)
            .send()
            .await
            .map_err(|e| format!("Network error: {e}"))?;

        Ok(())
    }

    // pub async fn delete(&self, table:&str, filter: &str) -> Result<(), String>{
    //     let request_url = format!("{}/rest/v1/{}?{}", self.url, table, filter);

    //     self.client
    //         .delete(&request_url)
    //         .header("apikey", &self.service_role_key)
    //         .header("Authorization", format!("Bearer {}", &self.service_role_key))
    //         .send()
    //         .await
    //         .map_err(|e| format!("Network error: {e}"))?;

    //     Ok(())
    // }
}