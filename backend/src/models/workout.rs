use serde::{Deserialize, Serialize};

use super::set::Set;

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct Workout {
    pub id: String,
    pub user_id: String,
    pub title: Option<String>,
    pub notes: Option<String>,
    pub total_volume: f64,
    pub duration_minutes: Option<i64>,
    pub is_completed: bool,
    pub is_public: bool,
    pub xp_earned: i64,
    pub started_at: String,
    pub completed_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct ExerciseGroup {
    pub id: String,
    pub workout_id: String,
    pub is_superset: bool,
    pub order_index: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone, sqlx::FromRow)]
pub struct WorkoutExercise {
    pub id: String,
    pub workout_id: String,
    pub exercise_id: String,
    pub group_id: Option<String>,
    pub order_index: i64,
    pub notes: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorkoutExerciseWithSets {
    pub id: String,
    pub workout_id: String,
    pub exercise_id: String,
    pub exercise_name: String,
    pub exercise_category: String,
    pub group_id: Option<String>,
    pub order_index: i64,
    pub notes: Option<String>,
    pub sets: Vec<Set>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ExerciseGroupWithExercises {
    pub id: String,
    pub workout_id: String,
    pub is_superset: bool,
    pub order_index: i64,
    pub exercises: Vec<WorkoutExerciseWithSets>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WorkoutDetail {
    pub workout: Workout,
    pub groups: Vec<ExerciseGroupWithExercises>,
    pub username: String,
    pub avatar_url: Option<String>,
    pub user_level: String,
    pub likes_count: i64,
    pub liked_by_me: bool,
}
