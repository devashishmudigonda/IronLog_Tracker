import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { workoutsApi, analyticsApi } from '../api'
import ExerciseSelector from '../components/ExerciseSelector'
import SetTracker from '../components/SetTracker'
import MuscleHeatmap from '../components/MuscleHeatmap'

const CATEGORY_COLORS = {
  Chest: '#ef4444', Back: '#3b82f6', Legs: '#22c55e',
  Shoulders: '#f59e0b', Arms: '#a78bfa', Core: '#06b6d4',
}

function useElapsed(startedAt) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    if (!startedAt) return
    const start = new Date(startedAt).getTime()
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [startedAt])
  return elapsed
}

function formatDuration(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function ActiveWorkout() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [workout, setWorkout] = useState(null)
  const [groups, setGroups] = useState([])
  const [totalVolume, setTotalVolume] = useState(0)
  const [showSelector, setShowSelector] = useState(false)
  const [expandedExercise, setExpandedExercise] = useState(null)
  const [completing, setCompleting] = useState(false)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showMuscles, setShowMuscles] = useState(false)
  const [workoutMuscles, setWorkoutMuscles] = useState([])

  const elapsed = useElapsed(workout?.started_at)

  useEffect(() => {
    workoutsApi.get(id)
      .then(res => {
        setWorkout(res.data.workout)
        setGroups(res.data.groups)
        setTotalVolume(res.data.workout.total_volume)
      })
      .catch(() => navigate('/'))
      .finally(() => setLoading(false))
  }, [id])

  const refreshMuscles = useCallback(() => {
    analyticsApi.getWorkoutMuscles(id)
      .then(res => setWorkoutMuscles(res.data.muscles ?? []))
      .catch(() => {})
  }, [id])

  const handleAddExercises = async (exerciseIds, isSuperset) => {
    setShowSelector(false)
    try {
      const res = await workoutsApi.addExercises(id, { exercises: exerciseIds, is_superset: isSuperset })
      const newGroup = {
        id: res.data.group.id,
        workout_id: res.data.group.workout_id,
        is_superset: res.data.group.is_superset,
        order_index: res.data.group.order_index,
        exercises: res.data.workout_exercises.map(we => ({
          id: we.id,
          workout_id: we.workout_id,
          exercise_id: we.exercise_id,
          exercise_name: we.exercise_name || 'Exercise',
          exercise_category: we.exercise_category || 'Other',
          group_id: we.group_id,
          order_index: we.order_index,
          notes: we.notes,
          sets: [],
        })),
      }

      // Fetch fresh data to get exercise names
      const detail = await workoutsApi.get(id)
      setGroups(detail.data.groups)
      setTotalVolume(detail.data.workout.total_volume)
      refreshMuscles()

      if (exerciseIds.length > 0) {
        const firstWeId = detail.data.groups[detail.data.groups.length - 1]?.exercises[0]?.id
        if (firstWeId) setExpandedExercise(firstWeId)
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleSetAdded = (weId, newSet) => {
    setGroups(prev => prev.map(g => ({
      ...g,
      exercises: g.exercises.map(ex =>
        ex.id === weId ? { ...ex, sets: [...ex.sets, newSet] } : ex
      )
    })))
  }

  const handleSetCompleted = (weId, setId, newTotalVolume) => {
    setGroups(prev => prev.map(g => ({
      ...g,
      exercises: g.exercises.map(ex =>
        ex.id === weId
          ? { ...ex, sets: ex.sets.map(s => s.id === setId ? { ...s, is_completed: true } : s) }
          : ex
      )
    })))
    setTotalVolume(newTotalVolume)
    refreshMuscles()
  }

  const handleSetDeleted = (weId, setId) => {
    setGroups(prev => prev.map(g => ({
      ...g,
      exercises: g.exercises.map(ex =>
        ex.id === weId ? { ...ex, sets: ex.sets.filter(s => s.id !== setId) } : ex
      )
    })))
  }

  const handleComplete = async () => {
    setCompleting(true)
    try {
      const res = await workoutsApi.complete(id)
      setSummary(res.data)
    } catch (e) {
      console.error(e)
    }
    setCompleting(false)
  }

  const totalSets = groups.reduce((acc, g) =>
    acc + g.exercises.reduce((a, ex) => a + ex.sets.filter(s => s.is_completed).length, 0), 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-bg">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (summary) {
    return <WorkoutSummary summary={summary} onDone={() => navigate('/')} />
  }

  return (
    <div className="min-h-screen bg-bg flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-surface border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-xs text-muted">Active Workout</p>
              <p className="text-2xl font-mono font-bold text-white">{formatDuration(elapsed)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted">Total Volume</p>
              <p className="text-2xl font-bold text-accent-light">{totalVolume.toLocaleString(undefined, { maximumFractionDigits: 1 })} <span className="text-sm font-normal text-muted">kg</span></p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <span>{groups.length} exercise{groups.length !== 1 ? 's' : ''}</span>
            <span>•</span>
            <span>{totalSets} sets done</span>
            {workoutMuscles.length > 0 && (
              <button
                onClick={() => setShowMuscles(v => !v)}
                className={`ml-auto flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all text-xs font-medium ${
                  showMuscles
                    ? 'bg-accent/20 border-accent text-accent-light'
                    : 'border-border text-muted hover:text-white hover:border-accent-light'
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h7" />
                </svg>
                Muscles
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Muscle panel */}
      {showMuscles && workoutMuscles.length > 0 && (
        <div className="max-w-2xl mx-auto w-full px-4 pt-3 animate-slide-up">
          <MuscleHeatmap muscles={workoutMuscles} title="Muscles in this workout" />
        </div>
      )}

      {/* Exercise list */}
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-4 space-y-3">
        {groups.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🏋️</div>
            <p className="text-muted">Tap <strong className="text-white">Add Exercise</strong> to begin</p>
          </div>
        ) : (
          groups.map(group => (
            <GroupCard
              key={group.id}
              group={group}
              expandedExercise={expandedExercise}
              onToggle={weId => setExpandedExercise(prev => prev === weId ? null : weId)}
              onSetAdded={handleSetAdded}
              onSetCompleted={handleSetCompleted}
              onSetDeleted={handleSetDeleted}
            />
          ))
        )}
      </div>

      {/* Bottom bar */}
      <div className="sticky bottom-0 z-30 bg-surface border-t border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex gap-3">
          <button
            onClick={() => setShowSelector(true)}
            className="btn-ghost flex-1 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Add Exercise
          </button>
          <button
            onClick={handleComplete}
            disabled={completing || groups.length === 0}
            className="btn-primary flex-1 disabled:opacity-40"
          >
            {completing ? 'Finishing...' : 'Finish Workout'}
          </button>
        </div>
      </div>

      {showSelector && (
        <ExerciseSelector
          onAdd={handleAddExercises}
          onClose={() => setShowSelector(false)}
        />
      )}
    </div>
  )
}

function GroupCard({ group, expandedExercise, onToggle, onSetAdded, onSetCompleted, onSetDeleted }) {
  return (
    <div className="card">
      {group.is_superset && (
        <div className="flex items-center gap-2 mb-2 text-xs text-amber-400 font-semibold">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.477.859h4z" />
          </svg>
          SUPERSET
        </div>
      )}

      <div className={`space-y-2 ${group.is_superset ? 'border-l-2 border-amber-500/40 pl-3' : ''}`}>
        {group.exercises.map(ex => (
          <ExerciseBlock
            key={ex.id}
            exercise={ex}
            isExpanded={expandedExercise === ex.id}
            onToggle={() => onToggle(ex.id)}
            onSetAdded={(set) => onSetAdded(ex.id, set)}
            onSetCompleted={(setId, vol) => onSetCompleted(ex.id, setId, vol)}
            onSetDeleted={(setId) => onSetDeleted(ex.id, setId)}
          />
        ))}
      </div>
    </div>
  )
}

function ExerciseBlock({ exercise, isExpanded, onToggle, onSetAdded, onSetCompleted, onSetDeleted }) {
  const completedSets = exercise.sets.filter(s => s.is_completed).length
  const color = CATEGORY_COLORS[exercise.exercise_category] || '#9ca3af'

  return (
    <div>
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 py-1 text-left"
      >
        <div className="w-1 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm">{exercise.exercise_name}</p>
          <p className="text-xs text-muted">
            {completedSets} set{completedSets !== 1 ? 's' : ''} completed
          </p>
        </div>
        <svg
          className={`w-4 h-4 text-muted transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="mt-2 animate-fade-in">
          <SetTracker
            workoutExerciseId={exercise.id}
            sets={exercise.sets}
            onSetAdded={onSetAdded}
            onSetCompleted={onSetCompleted}
            onSetDeleted={onSetDeleted}
          />
        </div>
      )}
    </div>
  )
}

function WorkoutSummary({ summary, onDone }) {
  const leveledUp = summary.leveled_up

  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center px-4 animate-fade-in">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="text-6xl mb-3">{leveledUp ? '🎉' : '💪'}</div>
          <h2 className="text-3xl font-extrabold text-white">
            {leveledUp ? 'Level Up!' : 'Workout Complete!'}
          </h2>
          {leveledUp && (
            <p className="text-accent-light font-semibold mt-1">You reached <strong>{summary.level}</strong>!</p>
          )}
        </div>

        <div className="card space-y-3">
          <SummaryRow icon="⚡" label="XP Earned" value={`+${summary.xp_earned} XP`} highlight />
          <SummaryRow icon="🏋️" label="Total Volume" value={`${(summary.total_volume || 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`} />
          <SummaryRow icon="⏱️" label="Duration" value={`${summary.duration_minutes || 0} min`} />
          <SummaryRow icon="🎯" label="Total XP" value={`${summary.total_xp?.toLocaleString()} XP`} />
          <SummaryRow icon="🏅" label="Level" value={summary.level} />
        </div>

        <button onClick={onDone} className="btn-primary w-full text-lg py-3">
          Back to Feed
        </button>
      </div>
    </div>
  )
}

function SummaryRow({ icon, label, value, highlight }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted text-sm flex items-center gap-2">
        <span>{icon}</span>{label}
      </span>
      <span className={`font-bold ${highlight ? 'text-accent-light text-lg' : 'text-white'}`}>{value}</span>
    </div>
  )
}
