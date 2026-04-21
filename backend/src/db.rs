use sqlx::SqlitePool;
use uuid::Uuid;

pub async fn seed_exercises(pool: &SqlitePool) -> anyhow::Result<()> {
    let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM exercises WHERE is_custom = 0")
        .fetch_one(pool)
        .await?;

    if count.0 > 0 {
        return Ok(());
    }

    let exercises = vec![
        ("Barbell Bench Press", "Chest", r#"["Pectorals","Triceps","Front Deltoids"]"#),
        ("Incline Bench Press", "Chest", r#"["Upper Pectorals","Triceps","Front Deltoids"]"#),
        ("Decline Bench Press", "Chest", r#"["Lower Pectorals","Triceps"]"#),
        ("Dumbbell Chest Fly", "Chest", r#"["Pectorals"]"#),
        ("Cable Fly", "Chest", r#"["Pectorals"]"#),
        ("Push-Up", "Chest", r#"["Pectorals","Triceps","Core"]"#),
        ("Dips (Chest)", "Chest", r#"["Lower Pectorals","Triceps"]"#),
        ("Deadlift", "Back", r#"["Erector Spinae","Glutes","Hamstrings","Traps"]"#),
        ("Pull-Up", "Back", r#"["Lats","Biceps","Rhomboids"]"#),
        ("Chin-Up", "Back", r#"["Lats","Biceps"]"#),
        ("Barbell Row", "Back", r#"["Lats","Rhomboids","Biceps"]"#),
        ("Dumbbell Row", "Back", r#"["Lats","Rhomboids","Biceps"]"#),
        ("Seated Cable Row", "Back", r#"["Lats","Rhomboids"]"#),
        ("Lat Pulldown", "Back", r#"["Lats","Biceps"]"#),
        ("T-Bar Row", "Back", r#"["Lats","Rhomboids","Erector Spinae"]"#),
        ("Romanian Deadlift", "Back", r#"["Hamstrings","Glutes","Erector Spinae"]"#),
        ("Barbell Squat", "Legs", r#"["Quadriceps","Glutes","Hamstrings","Core"]"#),
        ("Front Squat", "Legs", r#"["Quadriceps","Core","Glutes"]"#),
        ("Leg Press", "Legs", r#"["Quadriceps","Glutes","Hamstrings"]"#),
        ("Hack Squat", "Legs", r#"["Quadriceps","Glutes"]"#),
        ("Lunges", "Legs", r#"["Quadriceps","Glutes","Hamstrings"]"#),
        ("Bulgarian Split Squat", "Legs", r#"["Quadriceps","Glutes"]"#),
        ("Leg Extension", "Legs", r#"["Quadriceps"]"#),
        ("Lying Leg Curl", "Legs", r#"["Hamstrings"]"#),
        ("Seated Leg Curl", "Legs", r#"["Hamstrings"]"#),
        ("Standing Calf Raise", "Legs", r#"["Calves"]"#),
        ("Seated Calf Raise", "Legs", r#"["Calves"]"#),
        ("Overhead Press (Barbell)", "Shoulders", r#"["Deltoids","Triceps","Traps"]"#),
        ("Overhead Press (Dumbbell)", "Shoulders", r#"["Deltoids","Triceps"]"#),
        ("Arnold Press", "Shoulders", r#"["All Deltoid Heads","Triceps"]"#),
        ("Lateral Raise", "Shoulders", r#"["Lateral Deltoids"]"#),
        ("Front Raise", "Shoulders", r#"["Front Deltoids"]"#),
        ("Rear Delt Fly", "Shoulders", r#"["Rear Deltoids","Rhomboids"]"#),
        ("Face Pull", "Shoulders", r#"["Rear Deltoids","Rotator Cuff"]"#),
        ("Upright Row", "Shoulders", r#"["Lateral Deltoids","Traps"]"#),
        ("Shrugs", "Shoulders", r#"["Traps"]"#),
        ("Barbell Curl", "Arms", r#"["Biceps","Brachialis"]"#),
        ("Dumbbell Curl", "Arms", r#"["Biceps"]"#),
        ("Hammer Curl", "Arms", r#"["Brachialis","Brachioradialis"]"#),
        ("Incline Dumbbell Curl", "Arms", r#"["Biceps Long Head"]"#),
        ("Cable Curl", "Arms", r#"["Biceps"]"#),
        ("Preacher Curl", "Arms", r#"["Biceps Short Head"]"#),
        ("Concentration Curl", "Arms", r#"["Biceps"]"#),
        ("Tricep Pushdown (Cable)", "Arms", r#"["Triceps"]"#),
        ("Skull Crusher", "Arms", r#"["Triceps Long Head"]"#),
        ("Close-Grip Bench Press", "Arms", r#"["Triceps","Pectorals"]"#),
        ("Overhead Tricep Extension", "Arms", r#"["Triceps Long Head"]"#),
        ("Tricep Kickback", "Arms", r#"["Triceps Lateral Head"]"#),
        ("Diamond Push-Up", "Arms", r#"["Triceps","Pectorals"]"#),
        ("Plank", "Core", r#"["Transverse Abdominis","Obliques"]"#),
        ("Crunches", "Core", r#"["Rectus Abdominis"]"#),
        ("Bicycle Crunch", "Core", r#"["Obliques","Rectus Abdominis"]"#),
        ("Russian Twist", "Core", r#"["Obliques"]"#),
        ("Hanging Leg Raise", "Core", r#"["Lower Abs","Hip Flexors"]"#),
        ("Ab Wheel Rollout", "Core", r#"["Transverse Abdominis","Rectus Abdominis"]"#),
        ("Cable Crunch", "Core", r#"["Rectus Abdominis"]"#),
        ("V-Ups", "Core", r#"["Rectus Abdominis","Hip Flexors"]"#),
    ];

    for (name, category, muscles) in exercises {
        let id = Uuid::new_v4().to_string();
        sqlx::query(
            "INSERT INTO exercises (id, name, category, muscle_groups, is_custom) VALUES (?, ?, ?, ?, 0)"
        )
        .bind(&id)
        .bind(name)
        .bind(category)
        .bind(muscles)
        .execute(pool)
        .await?;
    }

    tracing::info!("Exercise library seeded successfully");
    Ok(())
}
