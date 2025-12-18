use redis::aio::ConnectionManager;
use redis::{AsyncCommands, RedisError};
use serde::{Deserialize, Serialize};

#[allow(dead_code)] // not yet implemented
#[derive(Clone)]
pub struct RedisClient {
    manager: ConnectionManager,
}

impl RedisClient {
    pub async fn new(redis_url: &str) -> Result<Self, RedisError> {
        let client = redis::Client::open(redis_url)?;
        let manager = ConnectionManager::new(client).await?;
        
        Ok(Self { manager })
    }

    pub async fn get<T>(&self, key: &str) -> Result<Option<T>, String>
    where
        T: for<'de> Deserialize<'de>,
    {
        let mut conn = self.manager.clone();
        
        let value: Option<String> = conn
            .get(key)
            .await
            .map_err(|e| format!("Redis GET error: {}", e))?;

        match value {
            Some(json_str) => {
                let deserialized: T = serde_json::from_str(&json_str)
                    .map_err(|e| format!("Failed to deserialize cache: {}", e))?;
                Ok(Some(deserialized))
            }
            None => Ok(None),
        }
    }
    pub async fn set<T>(&self, key: &str, value: &T, ttl_seconds: usize) -> Result<(), String>
    where
        T: Serialize,
    {
        let mut conn = self.manager.clone();
        
        let json_str = serde_json::to_string(value)
            .map_err(|e| format!("Failed to serialize value: {}", e))?;

        conn.set_ex::<_, _, ()>(key, json_str, ttl_seconds as u64)
            .await
            .map_err(|e| format!("Redis SET error: {}", e))?;

        Ok(())
    }

    pub async fn delete(&self, key: &str) -> Result<(), String> {
        let mut conn = self.manager.clone();
        
        conn.del::<_, ()>(key)
            .await
            .map_err(|e| format!("Redis DEL error: {}", e))?;

        Ok(())
    }

    pub async fn delete_pattern(&self, pattern: &str) -> Result<(), String> {
        let mut conn = self.manager.clone();
        
        let keys: Vec<String> = conn
            .keys(pattern)
            .await
            .map_err(|e| format!("Redis KEYS error: {}", e))?;

        if !keys.is_empty() {
            conn.del::<_, ()>(keys)
                .await
                .map_err(|e| format!("Redis DEL error: {}", e))?;
        }

        Ok(())
    }

    pub async fn exists(&self, key: &str) -> Result<bool, String> {
        let mut conn = self.manager.clone();
        
        let exists: bool = conn
            .exists(key)
            .await
            .map_err(|e| format!("Redis EXISTS error: {}", e))?;

        Ok(exists)
    }
    pub async fn expire(&self, key: &str, ttl_seconds: usize) -> Result<(), String> {
        let mut conn = self.manager.clone();
        
        conn.expire::<_, ()>(key, ttl_seconds as i64)
            .await
            .map_err(|e| format!("Redis EXPIRE error: {}", e))?;

        Ok(())
    }
}