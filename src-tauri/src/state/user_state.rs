use std::sync::Mutex;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SessionUser {
    pub bn_number: String,
    pub name: String,
    pub major: String,
    pub initial: Option<String>,
    pub nim: String,
    pub role: String,
}

#[derive(Default)]
pub struct UserState{
    pub session_user: Mutex<Option<SessionUser>>,
}

impl UserState{
    pub fn set_user(&self, user: SessionUser){
        let mut user_lock = self.session_user.lock().unwrap();
        *user_lock = Some(user);
    }

    pub fn get_user(&self) -> Option<SessionUser> {
        let user_lock = self.session_user.lock().unwrap();
        user_lock.clone()
    }

    pub fn clear_user(&self){
        let mut user_lock = self.session_user.lock().unwrap();
        *user_lock = None;
    }
}