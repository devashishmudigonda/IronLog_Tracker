use axum::{extract::State, Extension, Json};
use chrono::Utc;
use serde::Deserialize;
use std::sync::Arc;
use uuid::Uuid;

use crate::{
    error::AppError,
    middleware::auth::Claims,
    models::{set::Set, workout::WorkoutExercise},
    AppState,
};

#[derive(Deserialize)]
pub struct AddSetBody {
    pub reps: Option<i64>,
    pub weight: Option<f64>,
}

pub async fn add_set(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(we_id): axum::extract::Path<String>,
    Json(body): Json<AddSetBody>,
) -> Result<Json<Set>, AppError> {
    let we = sqlx::query_as::<_, WorkoutExercise>(
        "SELECT * FROM workout_exercises WHERE id = ?",
    )
    .bind(&we_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::NotFound)?;

    let (workout_user_id,): (String,) =
        sqlx::query_as("SELECT user_id FROM workouts WHERE id = ?")
            .bind(&we.workout_id)
            .fetch_one(&state.pool)
            .await?;

    if workout_user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    let (max_set,): (Option<i64>,) = sqlx::query_as(
        "SELECT MAX(set_number) FROM sets WHERE workout_exercise_id = ?",
    )
    .bind(&we_id)
    .fetch_one(&state.pool)
    .await?;
    let next_set = max_set.unwrap_or(0) + 1;

    let set_id = Uuid::new_v4().to_string();
    sqlx::query(
        "INSERT INTO sets (id, workout_exercise_id, set_number, reps, weight) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(&set_id)
    .bind(&we_id)
    .bind(next_set)
    .bind(body.reps)
    .bind(body.weight)
    .execute(&state.pool)
    .await?;

    let set = sqlx::query_as::<_, Set>("SELECT * FROM sets WHERE id = ?")
        .bind(&set_id)
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(set))
}

pub async fn complete_set(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(set_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let set = sqlx::query_as::<_, Set>("SELECT * FROM sets WHERE id = ?")
        .bind(&set_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    let (workout_id, workout_user_id): (String, String) = sqlx::query_as(
        "SELECT w.id, w.user_id FROM workouts w
         JOIN workout_exercises we ON we.workout_id = w.id
         WHERE we.id = ?",
    )
    .bind(&set.workout_exercise_id)
    .fetch_one(&state.pool)
    .await?;

    if workout_user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    let now = Utc::now().to_rfc3339();
    sqlx::query("UPDATE sets SET is_completed = 1, completed_at = ? WHERE id = ?")
        .bind(&now)
        .bind(&set_id)
        .execute(&state.pool)
        .await?;

    let volume_delta = set.weight.unwrap_or(0.0) * set.reps.unwrap_or(0) as f64;

    sqlx::query("UPDATE workouts SET total_volume = total_volume + ? WHERE id = ?")
        .bind(volume_delta)
        .bind(&workout_id)
        .execute(&state.pool)
        .await?;

    let (new_volume,): (f64,) =
        sqlx::query_as("SELECT total_volume FROM workouts WHERE id = ?")
            .bind(&workout_id)
            .fetch_one(&state.pool)
            .await?;

    Ok(Json(serde_json::json!({
        "set_id": set_id,
        "volume_added": volume_delta,
        "total_volume": new_volume
    })))
}

pub async fn update_set(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(set_id): axum::extract::Path<String>,
    Json(body): Json<AddSetBody>,
) -> Result<Json<Set>, AppError> {
    let set = sqlx::query_as::<_, Set>("SELECT * FROM sets WHERE id = ?")
        .bind(&set_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    let (_, workout_user_id): (String, String) = sqlx::query_as(
        "SELECT w.id, w.user_id FROM workouts w
         JOIN workout_exercises we ON we.workout_id = w.id
         WHERE we.id = ?",
    )
    .bind(&set.workout_exercise_id)
    .fetch_one(&state.pool)
    .await?;

    if workout_user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    sqlx::query("UPDATE sets SET reps = ?, weight = ? WHERE id = ?")
        .bind(body.reps)
        .bind(body.weight)
        .bind(&set_id)
        .execute(&state.pool)
        .await?;

    let updated = sqlx::query_as::<_, Set>("SELECT * FROM sets WHERE id = ?")
        .bind(&set_id)
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(updated))
}

pub async fn delete_set(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(set_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let set = sqlx::query_as::<_, Set>("SELECT * FROM sets WHERE id = ?")
        .bind(&set_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    let (workout_id, workout_user_id): (String, String) = sqlx::query_as(
        "SELECT w.id, w.user_id FROM workouts w
         JOIN workout_exercises we ON we.workout_id = w.id
         WHERE we.id = ?",
    )
    .bind(&set.workout_exercise_id)
    .fetch_one(&state.pool)
    .await?;

    if workout_user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    if set.is_completed {
        let volume_delta = set.weight.unwrap_or(0.0) * set.reps.unwrap_or(0) as f64;
        sqlx::query("UPDATE workouts SET total_volume = MAX(0, total_volume - ?) WHERE id = ?")
            .bind(volume_delta)
            .bind(&workout_id)
            .execute(&state.pool)
            .await?;
    }

    sqlx::query("DELETE FROM sets WHERE id = ?")
        .bind(&set_id)
        .execute(&state.pool)
        .await?;

    Ok(Json(serde_json::json!({ "deleted": true })))
}
