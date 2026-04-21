use axum::{extract::{Path, Query, State}, Extension, Json};
use serde::Deserialize;
use std::{collections::HashMap, sync::Arc};

use crate::{error::AppError, middleware::auth::Claims, AppState};

#[derive(Deserialize)]
pub struct CalendarQuery {
    pub year: Option<i32>,
    pub month: Option<i32>,
}

pub async fn get_calendar(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
    Query(params): Query<CalendarQuery>,
) -> Result<Json<serde_json::Value>, AppError> {
    let now = chrono::Utc::now();
    let year = params.year.unwrap_or(now.format("%Y").to_string().parse().unwrap_or(2024));
    let month = params.month.unwrap_or(now.format("%m").to_string().parse().unwrap_or(1));

    let rows: Vec<(String, f64, i64)> = sqlx::query_as(
        "SELECT DATE(completed_at) as day, SUM(total_volume) as volume, COUNT(*) as count
         FROM workouts
         WHERE user_id = ? AND is_completed = 1
           AND strftime('%Y', completed_at) = ?
           AND strftime('%m', completed_at) = ?
         GROUP BY DATE(completed_at)
         ORDER BY day",
    )
    .bind(&claims.sub)
    .bind(format!("{:04}", year))
    .bind(format!("{:02}", month))
    .fetch_all(&state.pool)
    .await?;

    let days: Vec<_> = rows
        .iter()
        .map(|(day, volume, count)| {
            serde_json::json!({ "date": day, "volume": volume, "workout_count": count })
        })
        .collect();

    // Streak: consecutive days with workouts up to today
    let all_days: Vec<(String,)> = sqlx::query_as(
        "SELECT DISTINCT DATE(completed_at) FROM workouts
         WHERE user_id = ? AND is_completed = 1
         ORDER BY DATE(completed_at) DESC",
    )
    .bind(&claims.sub)
    .fetch_all(&state.pool)
    .await?;

    let mut streak = 0i64;
    let today = chrono::Utc::now().date_naive();
    for (i, (day_str,)) in all_days.iter().enumerate() {
        let Ok(day) = day_str.parse::<chrono::NaiveDate>() else { break };
        let expected = today - chrono::Duration::days(i as i64);
        if day == expected { streak += 1; } else { break; }
    }

    Ok(Json(serde_json::json!({
        "year": year,
        "month": month,
        "days": days,
        "streak": streak,
    })))
}

pub async fn get_workout_muscles(
    State(state): State<Arc<AppState>>,
    _claims: Extension<Claims>,
    Path(workout_id): Path<String>,
) -> Result<Json<serde_json::Value>, AppError> {
    let rows: Vec<(String,)> = sqlx::query_as(
        "SELECT e.muscle_groups FROM exercises e
         JOIN workout_exercises we ON we.exercise_id = e.id
         WHERE we.workout_id = ?",
    )
    .bind(&workout_id)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(serde_json::json!({ "muscles": aggregate_muscles(rows) })))
}

pub async fn get_week_muscles(
    State(state): State<Arc<AppState>>,
    Extension(claims): Extension<Claims>,
) -> Result<Json<serde_json::Value>, AppError> {
    let rows: Vec<(String,)> = sqlx::query_as(
        "SELECT e.muscle_groups FROM exercises e
         JOIN workout_exercises we ON we.exercise_id = e.id
         JOIN workouts w ON w.id = we.workout_id
         WHERE w.user_id = ? AND w.is_completed = 1
           AND w.completed_at >= datetime('now', '-7 days')",
    )
    .bind(&claims.sub)
    .fetch_all(&state.pool)
    .await?;

    Ok(Json(serde_json::json!({ "muscles": aggregate_muscles(rows) })))
}

fn aggregate_muscles(rows: Vec<(String,)>) -> Vec<serde_json::Value> {
    let mut counts: HashMap<String, i32> = HashMap::new();
    for (mg_json,) in rows {
        if let Ok(muscles) = serde_json::from_str::<Vec<String>>(&mg_json) {
            for m in muscles {
                *counts.entry(m).or_insert(0) += 1;
            }
        }
    }
    counts
        .into_iter()
        .map(|(name, count)| serde_json::json!({ "name": name, "count": count }))
        .collect()
}
