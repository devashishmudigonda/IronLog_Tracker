import React, { useState, useEffect } from 'react'
import { feedApi } from '../api'
import WorkoutPost from '../components/WorkoutPost'
import { useAuth } from '../context/AuthContext'
import LevelBadge, { LevelProgressBar } from '../components/LevelBadge'
import { authApi } from '../api'

export default function Feed() {
  const { user } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [levelInfo, setLevelInfo] = useState(null)

  useEffect(() => {
    feedApi.getFeed()
      .then(res => setPosts(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))

    authApi.levelInfo()
      .then(res => setLevelInfo(res.data))
      .catch(console.error)
  }, [])

  return (
    <div className="space-y-4">
      {levelInfo && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-bold">
                {user?.username?.[0]?.toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-white">{user?.username}</p>
                <LevelBadge level={levelInfo.level} />
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold text-white">{levelInfo.xp.toLocaleString()}</p>
              <p className="text-xs text-muted">total XP</p>
            </div>
          </div>
          <LevelProgressBar xp={levelInfo.xp} level={levelInfo.level} nextLevelXp={levelInfo.next_level_xp} />
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="card animate-pulse">
              <div className="flex gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-surface" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 bg-surface rounded w-1/3" />
                  <div className="h-2 bg-surface rounded w-1/4" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[1,2,3].map(j => <div key={j} className="h-12 bg-surface rounded-xl" />)}
              </div>
            </div>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyFeed />
      ) : (
        posts.map(post => <WorkoutPost key={post.id} post={post} />)
      )}
    </div>
  )
}

function EmptyFeed() {
  return (
    <div className="text-center py-16">
      <div className="text-5xl mb-4">🏋️</div>
      <h3 className="text-lg font-semibold text-white mb-2">Your feed is empty</h3>
      <p className="text-muted text-sm mb-6 max-w-xs mx-auto">
        Log your first workout or follow other athletes to see their posts here.
      </p>
      <p className="text-xs text-muted">Hit <strong className="text-white">Start</strong> in the nav to begin</p>
    </div>
  )
}
