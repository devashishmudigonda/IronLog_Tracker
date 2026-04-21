use axum::{extract::State, Extension, Json};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::{
    error::AppError,
    middleware::auth::Claims,
    models::{
        set::Set,
        user::xp_to_level,
        workout::{
            ExerciseGroup, ExerciseGroupWithExercises, Workout, WorkoutDetail,
            WorkoutExercise, WorkoutExerciseWithSets,
        },
    },
    AppState,
};

#[derive(Deserialize)]
pub struct CreateWorkoutBody {
    pub title: Option<String>,
    pub is_public: Option<bool>,
}

#[derive(Deserialize)]
pub struct AddExercisesBody {
    pub exercises: Vec<String>, // exercise IDs
    pub is_superset: bool,
}

#[derive(Serialize)]
pub struct AddExercisesResponse {
    pub group: ExerciseGroup,
    pub workout_exercises: Vec<WorkoutExercise>,
}

pub async fn create_workout(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<CreateWorkoutBody>,
) -> Result<Json<Workout>, AppError> {
    let id = Uuid::new_v4().to_string();
    let is_public = body.is_public.unwrap_or(true) as i64;

    sqlx::query(
        "INSERT INTO workouts (id, user_id, title, is_public) VALUES (?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&claims.sub)
    .bind(&body.title)
    .bind(is_public)
    .execute(&state.pool)
    .await?;

    let workout = sqlx::query_as::<_, Workout>("SELECT * FROM workouts WHERE id = ?")
        .bind(&id)
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(workout))
}

async fn fetch_workout_detail(
    pool: &sqlx::SqlitePool,
    workout_id: &str,
    viewer_id: Option<&str>,
) -> Result<WorkoutDetail, AppError> {
    let workout = sqlx::query_as::<_, Workout>("SELECT * FROM workouts WHERE id = ?")
        .bind(workout_id)
        .fetch_optional(pool)
        .await?
        .ok_or(AppError::NotFound)?;

    let (username, avatar_url, user_level): (String, Option<String>, String) = sqlx::query_as(
        "SELECT username, avatar_url, level FROM users WHERE id = ?",
    )
    .bind(&workout.user_id)
    .fetch_one(pool)
    .await?;

    let groups = sqlx::query_as::<_, ExerciseGroup>(
        "SELECT * FROM workout_exercise_groups WHERE workout_id = ? ORDER BY order_index",
    )
    .bind(workout_id)
    .fetch_all(pool)
    .await?;

    let mut groups_with_exercises = Vec::new();

    for group in groups {
        let wes = sqlx::query_as::<_, WorkoutExercise>(
            "SELECT * FROM workout_exercises WHERE group_id = ? ORDER BY order_index",
        )
        .bind(&group.id)
        .fetch_all(pool)
        .await?;

        let mut exercises_with_sets = Vec::new();
        for we in wes {
            let sets = sqlx::query_as::<_, Set>(
                "SELECT * FROM sets WHERE workout_exercise_id = ? ORDER BY set_number",
            )
            .bind(&we.id)
            .fetch_all(pool)
            .await?;

            let (ex_name, ex_category): (String, String) =
                sqlx::query_as("SELECT name, category FROM exercises WHERE id = ?")
                    .bind(&we.exercise_id)
                    .fetch_one(pool)
                    .await?;

            exercises_with_sets.push(WorkoutExerciseWithSets {
                id: we.id,
                workout_id: we.workout_id,
                exercise_id: we.exercise_id,
                exercise_name: ex_name,
                exercise_category: ex_category,
                group_id: we.group_id,
                order_index: we.order_index,
                notes: we.notes,
                sets,
            });
        }

        groups_with_exercises.push(ExerciseGroupWithExercises {
            id: group.id,
            workout_id: group.workout_id,
            is_superset: group.is_superset,
            order_index: group.order_index,
            exercises: exercises_with_sets,
        });
    }

    let (likes_count,): (i64,) =
        sqlx::query_as("SELECT COUNT(*) FROM workout_likes WHERE workout_id = ?")
            .bind(workout_id)
            .fetch_one(pool)
            .await?;

    let liked_by_me = if let Some(uid) = viewer_id {
        let row: Option<(String, String)> = sqlx::query_as(
            "SELECT user_id, workout_id FROM workout_likes WHERE user_id = ? AND workout_id = ?",
        )
        .bind(uid)
        .bind(workout_id)
        .fetch_optional(pool)
        .await?;
        row.is_some()
    } else {
        false
    };

    Ok(WorkoutDetail {
        workout,
        groups: groups_with_exercises,
        username,
        avatar_url,
        user_level,
        likes_count,
        liked_by_me,
    })
}

pub async fn get_workout(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
) -> Result<Json<WorkoutDetail>, AppError> {
    let detail = fetch_workout_detail(&state.pool, &workout_id, Some(&claims.sub)).await?;
    Ok(Json(detail))
}

pub async fn add_exercise_group(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
    Json(body): Json<AddExercisesBody>,
) -> Result<Json<AddExercisesResponse>, AppError> {
    let workout = sqlx::query_as::<_, Workout>("SELECT * FROM workouts WHERE id = ?")
        .bind(&workout_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    if workout.user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    if body.exercises.is_empty() {
        return Err(AppError::BadRequest("No exercises provided".to_string()));
    }

    let (max_order,): (Option<i64>,) = sqlx::query_as(
        "SELECT MAX(order_index) FROM workout_exercise_groups WHERE workout_id = ?",
    )
    .bind(&workout_id)
    .fetch_one(&state.pool)
    .await?;
    let next_order = max_order.unwrap_or(-1) + 1;

    let group_id = Uuid::new_v4().to_string();
    let is_superset = body.is_superset as i64;

    sqlx::query(
        "INSERT INTO workout_exercise_groups (id, workout_id, is_superset, order_index) VALUES (?, ?, ?, ?)",
    )
    .bind(&group_id)
    .bind(&workout_id)
    .bind(is_superset)
    .bind(next_order)
    .execute(&state.pool)
    .await?;

    let mut workout_exercises = Vec::new();
    for (i, exercise_id) in body.exercises.iter().enumerate() {
        let we_id = Uuid::new_v4().to_string();
        sqlx::query(
            "INSERT INTO workout_exercises (id, workout_id, exercise_id, group_id, order_index) VALUES (?, ?, ?, ?, ?)",
        )
        .bind(&we_id)
        .bind(&workout_id)
        .bind(exercise_id)
        .bind(&group_id)
        .bind(i as i64)
        .execute(&state.pool)
        .await?;

        let we = sqlx::query_as::<_, WorkoutExercise>(
            "SELECT * FROM workout_exercises WHERE id = ?",
        )
        .bind(&we_id)
        .fetch_one(&state.pool)
        .await?;
        workout_exercises.push(we);
    }

    let group = sqlx::query_as::<_, ExerciseGroup>(
        "SELECT * FROM workout_exercise_groups WHERE id = ?",
    )
    .bind(&group_id)
    .fetch_one(&state.pool)
    .await?;

    Ok(Json(AddExercisesResponse {
        group,
        workout_exercises,
    }))
}

pub async fn complete_workout(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let workout = sqlx::query_as::<_, Workout>("SELECT * FROM workouts WHERE id = ?")
        .bind(&workout_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    if workout.user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    let now = Utc::now().to_rfc3339();

    let started: chrono::DateTime<chrono::Utc> = workout
        .started_at
        .parse()
        .unwrap_or_else(|_| Utc::now());
    let duration_minutes = (Utc::now() - started).num_minutes();

    let xp_earned = (workout.total_volume / 50.0).floor() as i64;

    sqlx::query(
        "UPDATE workouts SET is_completed = 1, completed_at = ?, duration_minutes = ?, xp_earned = ? WHERE id = ?",
    )
    .bind(&now)
    .bind(duration_minutes)
    .bind(xp_earned)
    .bind(&workout_id)
    .execute(&state.pool)
    .await?;

    sqlx::query("UPDATE users SET xp = xp + ? WHERE id = ?")
        .bind(xp_earned)
        .bind(&claims.sub)
        .execute(&state.pool)
        .await?;

    let (new_xp,): (i64,) = sqlx::query_as("SELECT xp FROM users WHERE id = ?")
        .bind(&claims.sub)
        .fetch_one(&state.pool)
        .await?;

    let new_level = xp_to_level(new_xp);
    sqlx::query("UPDATE users SET level = ? WHERE id = ?")
        .bind(new_level)
        .bind(&claims.sub)
        .execute(&state.pool)
        .await?;

    let leveled_up = new_level != workout_user_level(&state.pool, &claims.sub).await?;

    Ok(Json(serde_json::json!({
        "xp_earned": xp_earned,
        "total_xp": new_xp,
        "level": new_level,
        "leveled_up": leveled_up,
        "total_volume": workout.total_volume,
        "duration_minutes": duration_minutes
    })))
}

async fn workout_user_level(pool: &sqlx::SqlitePool, user_id: &str) -> Result<String, AppError> {
    let (level,): (String,) = sqlx::query_as("SELECT level FROM users WHERE id = ?")
        .bind(user_id)
        .fetch_one(pool)
        .await?;
    Ok(level)
}

pub async fn delete_workout(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(workout_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let workout = sqlx::query_as::<_, Workout>("SELECT * FROM workouts WHERE id = ?")
        .bind(&workout_id)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    if workout.user_id != claims.sub {
        return Err(AppError::Forbidden);
    }

    sqlx::query("DELETE FROM workouts WHERE id = ?")
        .bind(&workout_id)
        .execute(&state.pool)
        .await?;

    Ok(Json(serde_json::json!({ "deleted": true })))
}

pub async fn get_user_workouts(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(user_id): axum::extract::Path<String>,
) -> Result<Json<Vec<serde_json::Value>>, AppError> {
    let workouts = sqlx::query_as::<_, Workout>(
        "SELECT * FROM workouts WHERE user_id = ? AND is_completed = 1 ORDER BY completed_at DESC LIMIT 20",
    )
    .bind(&user_id)
    .fetch_all(&state.pool)
    .await?;

    let mut result = Vec::new();
    for w in workouts {
        let (likes,): (i64,) =
            sqlx::query_as("SELECT COUNT(*) FROM workout_likes WHERE workout_id = ?")
                .bind(&w.id)
                .fetch_one(&state.pool)
                .await?;

        let liked: bool = sqlx::query_as::<_, (String, String)>(
            "SELECT user_id, workout_id FROM workout_likes WHERE user_id = ? AND workout_id = ?",
        )
        .bind(&claims.sub)
        .bind(&w.id)
        .fetch_optional(&state.pool)
        .await?
        .is_some();

        result.push(serde_json::json!({
            "id": w.id,
            "title": w.title,
            "total_volume": w.total_volume,
            "duration_minutes": w.duration_minutes,
            "xp_earned": w.xp_earned,
            "completed_at": w.completed_at,
            "likes_count": likes,
            "liked_by_me": liked,
        }));
    }

    Ok(Json(result))
}
