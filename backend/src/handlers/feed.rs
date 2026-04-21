use axum::{extract::State, Extension, Json};
use std::sync::Arc;

use crate::{error::AppError, middleware::auth::Claims, models::workout::Workout, AppState};

pub async fn get_feed(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
) -> Result<Json<Vec<serde_json::Value>>, AppError> {
    let workouts = sqlx::query_as::<_, Workout>(
        "SELECT w.* FROM workouts w
         WHERE w.is_completed = 1 AND w.is_public = 1
         AND (
             w.user_id = ?
             OR w.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
         )
         ORDER BY w.completed_at DESC
         LIMIT 30",
    )
    .bind(&claims.sub)
    .bind(&claims.sub)
    .fetch_all(&state.pool)
    .await?;

    let mut feed = Vec::new();

    for w in workouts {
        let (username, avatar_url, user_level): (String, Option<String>, String) =
            sqlx::query_as("SELECT username, avatar_url, level FROM users WHERE id = ?")
                .bind(&w.user_id)
                .fetch_one(&state.pool)
                .await?;

        let (likes_count,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM workout_likes WHERE workout_id = ?")
                .bind(&w.id)
                .fetch_one(&state.pool)
                .await?;

        let liked_by_me: bool = sqlx::query_as::<_, (String, String)>(
            "SELECT user_id, workout_id FROM workout_likes WHERE user_id = ? AND workout_id = ?",
        )
        .bind(&claims.sub)
        .bind(&w.id)
        .fetch_optional(&state.pool)
        .await?
        .is_some();

        let exercise_names: Vec<String> = sqlx::query_as::<_, (String,)>(
            "SELECT DISTINCT e.name FROM exercises e
             JOIN workout_exercises we ON we.exercise_id = e.id
             WHERE we.workout_id = ?
             LIMIT 4",
        )
        .bind(&w.id)
        .fetch_all(&state.pool)
        .await?
        .into_iter()
        .map(|(n,)| n)
        .collect();

        let (set_count,): (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM sets s
             JOIN workout_exercises we ON we.id = s.workout_exercise_id
             WHERE we.workout_id = ? AND s.is_completed = 1",
        )
        .bind(&w.id)
        .fetch_one(&state.pool)
        .await?;

        feed.push(serde_json::json!({
            "id": w.id,
            "user_id": w.user_id,
            "username": username,
            "avatar_url": avatar_url,
            "user_level": user_level,
            "title": w.title,
            "total_volume": w.total_volume,
            "duration_minutes": w.duration_minutes,
            "xp_earned": w.xp_earned,
            "exercise_names": exercise_names,
            "set_count": set_count,
            "completed_at": w.completed_at,
            "likes_count": likes_count,
            "liked_by_me": liked_by_me,
        }));
    }

    Ok(Json(feed))
}

pub async fn like_workout(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let existing: Option<(String, String)> = sqlx::query_as(
        "SELECT user_id, workout_id FROM workout_likes WHERE user_id = ? AND workout_id = ?",
    )
    .bind(&claims.sub)
    .bind(&workout_id)
    .fetch_optional(&state.pool)
    .await?;

    if existing.is_some() {
        sqlx::query("DELETE FROM workout_likes WHERE user_id = ? AND workout_id = ?")
            .bind(&claims.sub)
            .bind(&workout_id)
            .execute(&state.pool)
            .await?;
        let (count,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM workout_likes WHERE workout_id = ?")
                .bind(&workout_id)
                .fetch_one(&state.pool)
                .await?;
        Ok(Json(serde_json::json!({ "liked": false, "likes_count": count })))
    } else {
        sqlx::query("INSERT INTO workout_likes (user_id, workout_id) VALUES (?, ?)")
            .bind(&claims.sub)
            .bind(&workout_id)
            .execute(&state.pool)
            .await?;
        let (count,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM workout_likes WHERE workout_id = ?")
                .bind(&workout_id)
                .fetch_one(&state.pool)
                .await?;
        Ok(Json(serde_json::json!({ "liked": true, "likes_count": count })))
    }
}

pub async fn add_comment(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
    Json(body): Json<serde_json::Value>,
) -> Result<Json<serde_json::Value>, AppError> {
    let content = body
        .get("content")
        .and_then(|v| v.as_str())
        .ok_or(AppError::BadRequest("content required".to_string()))?;

    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        "INSERT INTO workout_comments (id, user_id, workout_id, content, created_at) VALUES (?, ?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&claims.sub)
    .bind(&workout_id)
    .bind(content)
    .bind(&now)
    .execute(&state.pool)
    .await?;

    let (username,): (String,) = sqlx::query_as("SELECT username FROM users WHERE id = ?")
        .bind(&claims.sub)
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(serde_json::json!({
        "id": id,
        "user_id": claims.sub,
        "username": username,
        "content": content,
        "created_at": now,
    })))
}

pub async fn get_comments(
    State(state): State<Arc<AppState>>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
) -> Result<Json<Vec<serde_json::Value>>, AppError> {
    let rows: Vec<(String, String, String, String, String)> = sqlx::query_as(
        "SELECT c.id, c.user_id, u.username, c.content, c.created_at
         FROM workout_comments c JOIN users u ON u.id = c.user_id
         WHERE c.workout_id = ? ORDER BY c.created_at ASC",
    )
    .bind(&workout_id)
    .fetch_all(&state.pool)
    .await?;

    let comments = rows
        .into_iter()
        .map(|(id, user_id, username, content, created_at)| {
            serde_json::json!({ "id": id, "user_id": user_id, "username": username, "content": content, "created_at": created_at })
        })
        .collect();

    Ok(Json(comments))
}

pub async fn explore(
    State(state): State<Arc<AppState>>,
) -> Result<Json<Vec<serde_json::Value>>, AppError> {
    let workouts = sqlx::query_as::<_, Workout>(
        "SELECT w.* FROM workouts w
         WHERE w.is_completed = 1 AND w.is_public = 1
         ORDER BY w.completed_at DESC
         LIMIT 20",
    )
    .fetch_all(&state.pool)
    .await?;

    let mut result = Vec::new();
    for w in workouts {
        let (username, avatar_url, user_level): (String, Option<String>, String) =
            sqlx::query_as("SELECT username, avatar_url, level FROM users WHERE id = ?")
                .bind(&w.user_id)
                .fetch_one(&state.pool)
                .await?;

        let (likes_count,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM workout_likes WHERE workout_id = ?")
                .bind(&w.id)
                .fetch_one(&state.pool)
                .await?;

        let exercise_names: Vec<String> = sqlx::query_as::<_, (String,)>(
            "SELECT DISTINCT e.name FROM exercises e
             JOIN workout_exercises we ON we.exercise_id = e.id
             WHERE we.workout_id = ? LIMIT 4",
        )
        .bind(&w.id)
        .fetch_all(&state.pool)
        .await?
        .into_iter()
        .map(|(n,)| n)
        .collect();

        result.push(serde_json::json!({
            "id": w.id,
            "user_id": w.user_id,
            "username": username,
            "avatar_url": avatar_url,
            "user_level": user_level,
            "title": w.title,
            "total_volume": w.total_volume,
            "duration_minutes": w.duration_minutes,
            "xp_earned": w.xp_earned,
            "exercise_names": exercise_names,
            "completed_at": w.completed_at,
            "likes_count": likes_count,
            "liked_by_me": false,
        }));
    }

    Ok(Json(result))
}
