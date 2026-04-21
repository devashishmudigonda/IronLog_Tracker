use axum::{extract::State, Extension, Json};
use chrono::{Duration, Utc};
use jsonwebtoken::{encode, EncodingKey, Header};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use crate::{
    error::AppError,
    middleware::auth::Claims,
    models::user::{xp_for_next_level, User},
    AppState,
};

#[derive(Deserialize)]
pub struct RegisterBody {
    pub username: String,
    pub email: String,
    pub password: String,
}

#[derive(Deserialize)]
pub struct LoginBody {
    pub email: String,
    pub password: String,
}

#[derive(Serialize)]
pub struct AuthResponse {
    pub token: String,
    pub user: UserResponse,
}

#[derive(Serialize)]
pub struct UserResponse {
    pub id: String,
    pub username: String,
    pub email: String,
    pub xp: i64,
    pub level: String,
    pub next_level_xp: i64,
    pub avatar_url: Option<String>,
    pub bio: Option<String>,
}

fn make_token(user_id: &str, username: &str, secret: &str) -> Result<String, AppError> {
    let exp = (Utc::now() + Duration::days(7)).timestamp() as usize;
    let claims = Claims {
        sub: user_id.to_string(),
        username: username.to_string(),
        exp,
    };
    let token = encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )?;
    Ok(token)
}

fn user_to_response(user: &User) -> UserResponse {
    UserResponse {
        id: user.id.clone(),
        username: user.username.clone(),
        email: user.email.clone(),
        xp: user.xp,
        level: user.level.clone(),
        next_level_xp: xp_for_next_level(user.xp),
        avatar_url: user.avatar_url.clone(),
        bio: user.bio.clone(),
    }
}

pub async fn register(
    State(state): State<Arc<AppState>>,
    Json(body): Json<RegisterBody>,
) -> Result<Json<AuthResponse>, AppError> {
    let existing = sqlx::query_as::<_, User>("SELECT * FROM users WHERE email = ? OR username = ?")
        .bind(&body.email)
        .bind(&body.username)
        .fetch_optional(&state.pool)
        .await?;

    if existing.is_some() {
        return Err(AppError::Conflict(
            "Email or username already taken".to_string(),
        ));
    }

    let hash = bcrypt::hash(&body.password, 10)
        .map_err(|e| AppError::Internal(anyhow::anyhow!(e)))?;

    let id = Uuid::new_v4().to_string();
    sqlx::query(
        "INSERT INTO users (id, username, email, password_hash) VALUES (?, ?, ?, ?)",
    )
    .bind(&id)
    .bind(&body.username)
    .bind(&body.email)
    .bind(&hash)
    .execute(&state.pool)
    .await?;

    let user = sqlx::query_as::<_, User>("SELECT * FROM users WHERE id = ?")
        .bind(&id)
        .fetch_one(&state.pool)
        .await?;

    let token = make_token(&user.id, &user.username, &state.jwt_secret)?;
    Ok(Json(AuthResponse {
        token,
        user: user_to_response(&user),
    }))
}

pub async fn login(
    State(state): State<Arc<AppState>>,
    Json(body): Json<LoginBody>,
) -> Result<Json<AuthResponse>, AppError> {
    let user = sqlx::query_as::<_, User>("SELECT * FROM users WHERE email = ?")
        .bind(&body.email)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::BadRequest("Invalid email or password".to_string()))?;

    let valid = bcrypt::verify(&body.password, &user.password_hash)
        .map_err(|e| AppError::Internal(anyhow::anyhow!(e)))?;

    if !valid {
        return Err(AppError::BadRequest("Invalid email or password".to_string()));
    }

    let token = make_token(&user.id, &user.username, &state.jwt_secret)?;
    Ok(Json(AuthResponse {
        token,
        user: user_to_response(&user),
    }))
}

pub async fn me(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
) -> Result<Json<UserResponse>, AppError> {
    let user = sqlx::query_as::<_, User>("SELECT * FROM users WHERE id = ?")
        .bind(&claims.sub)
        .fetch_optional(&state.pool)
        .await?
        .ok_or(AppError::NotFound)?;

    Ok(Json(user_to_response(&user)))
}

pub async fn get_user(
    State(state): State<Arc<AppState>>,
    axum::extract::Path(user_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let row = sqlx::query_as::<_, (String, String, Option<String>, Option<String>, i64, String)>(
        "SELECT id, username, avatar_url, bio, xp, level FROM users WHERE id = ?",
    )
    .bind(&user_id)
    .fetch_optional(&state.pool)
    .await?
    .ok_or(AppError::NotFound)?;

    let (total_workouts,): (i64,) =
        sqlx::query_as("SELECT COUNT(*) FROM workouts WHERE user_id = ? AND is_completed = 1")
            .bind(&user_id)
            .fetch_one(&state.pool)
            .await?;

    let (total_volume,): (f64,) = sqlx::query_as(
        "SELECT COALESCE(SUM(total_volume), 0) FROM workouts WHERE user_id = ? AND is_completed = 1",
    )
    .bind(&user_id)
    .fetch_one(&state.pool)
    .await?;

    Ok(Json(serde_json::json!({
        "id": row.0,
        "username": row.1,
        "avatar_url": row.2,
        "bio": row.3,
        "xp": row.4,
        "level": row.5,
        "next_level_xp": xp_for_next_level(row.4),
        "stats": {
            "total_workouts": total_workouts,
            "total_volume_kg": total_volume,
        }
    })))
}

pub async fn update_profile(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    Json(body): Json<serde_json::Value>,
) -> Result<Json<UserResponse>, AppError> {
    if let Some(bio) = body.get("bio").and_then(|v| v.as_str()) {
        sqlx::query("UPDATE users SET bio = ? WHERE id = ?")
            .bind(bio)
            .bind(&claims.sub)
            .execute(&state.pool)
            .await?;
    }

    let user = sqlx::query_as::<_, User>("SELECT * FROM users WHERE id = ?")
        .bind(&claims.sub)
        .fetch_one(&state.pool)
        .await?;

    Ok(Json(user_to_response(&user)))
}

pub async fn follow_user(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    axum::extract::Path(target_id): axum::extract::Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    if claims.sub == target_id {
        return Err(AppError::BadRequest("Cannot follow yourself".to_string()));
    }

    let existing: Option<(String, String)> =
        sqlx::query_as("SELECT follower_id, following_id FROM follows WHERE follower_id = ? AND following_id = ?")
            .bind(&claims.sub)
            .bind(&target_id)
            .fetch_optional(&state.pool)
            .await?;

    if existing.is_some() {
        sqlx::query("DELETE FROM follows WHERE follower_id = ? AND following_id = ?")
            .bind(&claims.sub)
            .bind(&target_id)
            .execute(&state.pool)
            .await?;
        Ok(Json(serde_json::json!({ "following": false })))
    } else {
        sqlx::query("INSERT INTO follows (follower_id, following_id) VALUES (?, ?)")
            .bind(&claims.sub)
            .bind(&target_id)
            .execute(&state.pool)
            .await?;
        Ok(Json(serde_json::json!({ "following": true })))
    }
}

pub async fn get_level_info(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
) -> Result<Json<serde_json::Value>, AppError> {
    let user = sqlx::query_as::<_, User>("SELECT * FROM users WHERE id = ?")
        .bind(&claims.sub)
        .fetch_one(&state.pool)
        .await?;

    let next_xp = xp_for_next_level(user.xp);
    let prev_xp = match user.xp {
        0..=499 => 0,
        500..=1999 => 500,
        2000..=5999 => 2000,
        6000..=14999 => 6000,
        15000..=39999 => 15000,
        _ => 40000,
    };

    let progress = if next_xp == i64::MAX {
        100.0
    } else {
        let range = (next_xp - prev_xp) as f64;
        let earned = (user.xp - prev_xp) as f64;
        (earned / range * 100.0).min(100.0)
    };

    Ok(Json(serde_json::json!({
        "xp": user.xp,
        "level": user.level,
        "next_level_xp": next_xp,
        "prev_level_xp": prev_xp,
        "progress_percent": progress,
        "levels": [
            { "name": "Rookie", "min_xp": 0, "color": "#9ca3af" },
            { "name": "Amateur", "min_xp": 500, "color": "#60a5fa" },
            { "name": "Intermediate", "min_xp": 2000, "color": "#34d399" },
            { "name": "Advanced", "min_xp": 6000, "color": "#a78bfa" },
            { "name": "Elite", "min_xp": 15000, "color": "#f59e0b" },
            { "name": "Legend", "min_xp": 40000, "color": "#ef4444" }
        ]
    })))
}
