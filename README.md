# IronLog — Gym Tracker

Strava for weightlifting. Track workouts, follow athletes, earn XP.

## Stack
- **Backend:** Rust + Axum + SQLx (SQLite)
- **Frontend:** React + Vite + Tailwind CSS

---

## Running locally

### Backend

```bash
cd backend

# Install Rust if needed: https://rustup.rs
# No external database needed — uses SQLite automatically

cargo run
# API runs on http://localhost:3000
```

### Frontend

```bash
cd frontend

npm install
npm run dev
# App runs on http://localhost:5173
```

---

## Features

- **Social feed** — see workouts from people you follow
- **Workout sessions** — timer, volume tracker, exercise log
- **Exercise library** — 55+ exercises across 6 categories
- **Superset support** — add exercises as supersets
- **Set tracking** — reps + weight per set, check off when done
- **Live volume** — total kg updates as you complete sets
- **Gamification** — XP per workout, 6 levels (Rookie → Legend)
- **Level roadmap** — visual progress on your profile
- **Social** — likes, comments, follow users
- **Explore** — discover public workouts from all users

## Gamification

| Level        | XP Required |
|---|---|
| Rookie       | 0           |
| Amateur      | 500         |
| Intermediate | 2,000       |
| Advanced     | 6,000       |
| Elite        | 15,000      |
| Legend       | 40,000      |

XP per workout = `floor(total_volume_kg / 50)`
e.g., lifting 5,000 kg total in a session = 100 XP
