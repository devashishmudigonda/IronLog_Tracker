use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct User {
    pub id: String,
    pub username: String,
    pub email: String,
    #[serde(skip_serializing)]
    pub password_hash: String,
    pub avatar_url: Option<String>,
    pub bio: Option<String>,
    pub xp: i64,
    pub level: String,
    pub created_at: String,
}

pub fn xp_to_level(xp: i64) -> &'static str {
    match xp {
        0..=499 => "Rookie",
        500..=1999 => "Amateur",
        2000..=5999 => "Intermediate",
        6000..=14999 => "Advanced",
        15000..=39999 => "Elite",
        _ => "Legend",
    }
}

pub fn xp_for_next_level(xp: i64) -> i64 {
    match xp {
        0..=499 => 500,
        500..=1999 => 2000,
        2000..=5999 => 6000,
        6000..=14999 => 15000,
        15000..=39999 => 40000,
        _ => i64::MAX,
    }
}
