import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { usersApi, authApi, analyticsApi } from '../api'
import { useAuth } from '../context/AuthContext'
import LevelBadge, { LevelProgressBar } from '../components/LevelBadge'
import WorkoutCalendar from '../components/WorkoutCalendar'
import MuscleHeatmap from '../components/MuscleHeatmap'
import { formatDistanceToNow } from 'date-fns'

const TABS = ['Workouts', 'Calendar', 'Muscles']

export default function Profile() {
  const { id } = useParams()
  const { user: me } = useAuth()
  const [profile, setProfile]     = useState(null)
  const [workouts, setWorkouts]   = useState([])
  const [levelInfo, setLevelInfo] = useState(null)
  const [weekMuscles, setWeekMuscles] = useState([])
  const [loading, setLoading]     = useState(true)
  const [following, setFollowing] = useState(false)
  const [tab, setTab]             = useState('Workouts')

  const isMe = me?.id === id

  useEffect(() => {
    Promise.all([
      usersApi.getUser(id),
      usersApi.getUserWorkouts(id),
      isMe ? authApi.levelInfo() : Promise.resolve(null),
      isMe ? analyticsApi.getWeekMuscles() : Promise.resolve(null),
    ])
      .then(([profileRes, workoutsRes, levelRes, musclesRes]) => {
        setProfile(profileRes.data)
        setWorkouts(workoutsRes.data)
        if (levelRes) setLevelInfo(levelRes.data)
        if (musclesRes) setWeekMuscles(musclesRes.data.muscles ?? [])
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  const handleFollow = async () => {
    try {
      const res = await usersApi.follow(id)
      setFollowing(res.data.following)
    } catch (e) { console.error(e) }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!profile) return <div className="text-center py-16 text-muted">User not found</div>

  return (
    <div className="space-y-4">
      {/* Profile card */}
      <div className="card">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center text-white text-2xl font-extrabold">
              {profile.username[0].toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{profile.username}</h2>
              <LevelBadge level={profile.level} size="lg" />
            </div>
          </div>
          {!isMe && (
            <button
              onClick={handleFollow}
              className={following ? 'btn-ghost text-sm' : 'btn-primary text-sm'}
            >
              {following ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        {profile.bio && (
          <p className="text-gray-300 text-sm mb-4">{profile.bio}</p>
        )}

        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Workouts" value={profile.stats?.total_workouts ?? 0} />
          <StatCard label="Volume (kg)" value={fmt(profile.stats?.total_volume_kg ?? 0)} />
          <StatCard label="XP" value={(profile.xp ?? 0).toLocaleString()} />
        </div>

        {isMe && levelInfo && (
          <div className="mt-4">
            <LevelProgressBar xp={levelInfo.xp} level={levelInfo.level} nextLevelXp={levelInfo.next_level_xp} />
          </div>
        )}
      </div>

      {/* Level roadmap (own profile only) */}
      {isMe && levelInfo && (
        <LevelRoadmap currentLevel={profile.level} xp={profile.xp} levels={levelInfo.levels} />
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-surface rounded-xl p-1">
        {(isMe ? TABS : ['Workouts']).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${
              tab === t ? 'bg-card text-white shadow' : 'text-muted hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Workouts' && (
        <div className="space-y-3">
          {workouts.length === 0 ? (
            <div className="text-center py-8 text-muted text-sm">No completed workouts yet</div>
          ) : (
            workouts.map(w => <WorkoutRow key={w.id} workout={w} />)
          )}
        </div>
      )}

      {tab === 'Calendar' && isMe && (
        <WorkoutCalendar />
      )}

      {tab === 'Muscles' && isMe && (
        <MuscleHeatmap muscles={weekMuscles} title="Muscles Worked — Last 7 Days" />
      )}
    </div>
  )
}

// ── helpers ──────────────────────────────────────────────────────────────────

function fmt(n) {
  return Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })
}

function StatCard({ label, value }) {
  return (
    <div className="bg-surface rounded-xl p-3 text-center">
      <p className="text-xl font-bold text-white">{value}</p>
      <p className="text-xs text-muted mt-0.5">{label}</p>
    </div>
  )
}

function WorkoutRow({ workout }) {
  const timeAgo = workout.completed_at
    ? formatDistanceToNow(new Date(workout.completed_at), { addSuffix: true })
    : ''
  return (
    <div className="card flex items-center justify-between">
      <div>
        <p className="font-semibold text-white text-sm">{workout.title || 'Workout'}</p>
        <p className="text-xs text-muted mt-0.5">{timeAgo}</p>
      </div>
      <div className="text-right space-y-0.5">
        <p className="text-sm font-bold text-white">{fmt(workout.total_volume || 0)} kg</p>
        <p className="text-xs text-accent-light">+{workout.xp_earned} XP</p>
      </div>
    </div>
  )
}

function LevelRoadmap({ currentLevel, xp, levels }) {
  return (
    <div className="card">
      <h3 className="font-bold text-white mb-4">Level Roadmap</h3>
      <div className="space-y-3">
        {levels.map((lvl, i) => {
          const isUnlocked = xp >= lvl.min_xp
          const isCurrent  = lvl.name === currentLevel
          return (
            <div key={lvl.name} className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-all"
                style={{
                  backgroundColor: `${lvl.color}20`,
                  border: `2px solid ${isCurrent ? lvl.color : isUnlocked ? lvl.color + '60' : '#374151'}`,
                  color: lvl.color,
                  opacity: isUnlocked ? 1 : 0.35,
                }}
              >
                {i + 1}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-semibold ${isUnlocked ? 'text-white' : 'text-muted'}`}>
                    {lvl.name}
                  </span>
                  {isCurrent && (
                    <span className="text-xs bg-accent/20 text-accent-light px-2 py-0.5 rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted">{lvl.min_xp.toLocaleString()} XP</span>
              </div>
              {isUnlocked && (
                <svg className="w-4 h-4 flex-shrink-0" style={{ color: lvl.color }} fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"/>
                </svg>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
