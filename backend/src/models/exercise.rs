use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct Exercise {
    pub id: String,
    pub name: String,
    pub category: String,
    pub muscle_groups: String, // JSON array stored as text
    pub description: Option<String>,
    pub is_custom: bool,
    pub created_by: Option<String>,
}
