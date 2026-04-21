use axum::{middleware, routing::{get, post, put}, Router};
use std::sync::Arc;

use crate::{
    handlers::{analytics, auth, exercises, feed, sets, workouts},
    middleware::auth::require_auth,
    AppState,
};

pub fn create_router(state: Arc<AppState>) -> Router {
    let public = Router::new()
        .route("/api/auth/register", post(auth::register))
        .route("/api/auth/login", post(auth::login))
        .route("/api/explore", get(feed::explore))
        .with_state(state.clone());

    let protected = Router::new()
        .route("/api/auth/me", get(auth::me))
        .route("/api/auth/profile", put(auth::update_profile))
        .route("/api/auth/level", get(auth::get_level_info))
        .route("/api/users/:id", get(auth::get_user))
        .route("/api/users/:id/follow", post(auth::follow_user))
        .route("/api/users/:id/workouts", get(workouts::get_user_workouts))
        .route("/api/exercises", get(exercises::list_exercises))
        .route("/api/exercises/custom", post(exercises::create_custom_exercise))
        .route("/api/feed", get(feed::get_feed))
        .route("/api/workouts", post(workouts::create_workout))
        .route("/api/workouts/:id", get(workouts::get_workout))
        .route("/api/workouts/:id/delete", post(workouts::delete_workout))
        .route("/api/workouts/:id/exercises", post(workouts::add_exercise_group))
        .route("/api/workouts/:id/complete", post(workouts::complete_workout))
        .route("/api/workouts/:id/like", post(feed::like_workout))
        .route("/api/workouts/:id/comments", get(feed::get_comments).post(feed::add_comment))
        .route("/api/workout-exercises/:id/sets", post(sets::add_set))
        .route("/api/sets/:id/complete", post(sets::complete_set))
        .route("/api/sets/:id", put(sets::update_set).delete(sets::delete_set))
        .route("/api/analytics/calendar", get(analytics::get_calendar))
        .route("/api/analytics/muscles/week", get(analytics::get_week_muscles))
        .route("/api/workouts/:id/muscles", get(analytics::get_workout_muscles))
        .route_layer(middleware::from_fn_with_state(state.clone(), require_auth))
        .with_state(state);

    Router::new().merge(public).merge(protected)
}
