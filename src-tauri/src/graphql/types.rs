use serde::{Deserialize, Serialize};

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct User {
    pub bn_number: String,
    pub name: String,
    pub major: String,
    pub initial: Option<String>,
    pub nim: String,
    pub role: String,
}

#[derive(Debug, Deserialize)]
pub struct AllUserResponse {
    #[serde(rename = "getAllUser")]
    pub get_all_user: Vec<User>,
}

#[derive(Debug, Deserialize)]
pub struct UserData {
    #[serde(rename = "getUserByNIM")]
    pub get_user_by_nim: Option<User>,
    #[serde(rename = "getUserByInitial")]
    pub get_user_by_initial: Option<User>,
}

#[derive(Debug, Deserialize)]
pub struct PasswordNIM {
    #[serde(rename = "getPasswordByNIM")]
    pub get_password_by_nim: String,
}

#[derive(Debug, Deserialize)]
pub struct PasswordInitial {
    #[serde(rename = "getPasswordByInitial")]
    pub get_password_by_initial: String,
}