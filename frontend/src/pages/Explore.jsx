import React, { useState, useEffect } from 'react'
import { feedApi } from '../api'
import WorkoutPost from '../components/WorkoutPost'

export default function Explore() {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    feedApi.explore()
      .then(res => setPosts(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <h2 className="text-xl font-bold">Explore</h2>
        <span className="text-muted text-sm">Global workouts</span>
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted">Loading...</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <div className="text-4xl mb-3">🌍</div>
          <p>No workouts yet. Be the first!</p>
        </div>
      ) : (
        posts.map(post => <WorkoutPost key={post.id} post={post} />)
      )}
    </div>
  )
}
