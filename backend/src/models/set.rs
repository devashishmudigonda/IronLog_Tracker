use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct Set {
    pub id: String,
    pub workout_exercise_id: String,
    pub set_number: i64,
    pub reps: Option<i64>,
    pub weight: Option<f64>,
    pub is_completed: bool,
    pub completed_at: Option<String>,
}
