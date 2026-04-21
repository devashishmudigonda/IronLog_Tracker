use axum::{extract::State, Extension, Json};
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::{
    error::AppError, middleware::auth::Claims, models::exercise::Exercise, AppState,
};

pub async fn list_exercises(
    State(state): State<Arc<AppState>>,
) -> Result<Json<Vec<Exercise>>, AppError> {
    let exercises = sqlx::query_as::<_, Exercise>(
        "SELECT * FROM exercises ORDER BY category, name",
    )
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(exercises))
}

#[derive(Deserialize)]
pub struct CreateExerciseBody {
    pub name: String,
    pub category: String,
    pub muscle_groups: Vec<String>,
    pub description: Option<String>,
}

pub async fn create_custom_exercise(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<CreateExerciseBody>,
) -> Result<Json<Exercise>, AppError> {
    let id = Uuid::new_v4().to_string();
    let muscles = serde_json::to_string(&body.muscle_groups).unwrap_or_else(|_| "[]".to_string());

    sqlx::query(
        "INSERT INTO exercises (id, name, category, muscle_groups, description, is_custom, created_by)
         VALUES (?, ?, ?, ?, ?, 1, ?)",
    )
    .bind(&id)
    .bind(&body.name)
    .bind(&body.category)
    .bind(&muscles)
    .bind(&body.description)
    .bind(&claims.sub)
    .execute(&state.pool)
    .await?;

    let ex = sqlx::query_as::<_, Exercise>("SELECT * FROM exercises WHERE id = ?")
        .bind(&id)
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(ex))
}
