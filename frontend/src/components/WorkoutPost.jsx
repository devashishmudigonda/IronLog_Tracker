import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import LevelBadge from './LevelBadge'
import { workoutsApi } from '../api'
import { useAuth } from '../context/AuthContext'

const CATEGORY_COLORS = {
  Chest: '#ef4444', Back: '#3b82f6', Legs: '#22c55e',
  Shoulders: '#f59e0b', Arms: '#a78bfa', Core: '#06b6d4',
}

export default function WorkoutPost({ post, onUpdate }) {
  const { user } = useAuth()
  const [liked, setLiked] = useState(post.liked_by_me)
  const [likeCount, setLikeCount] = useState(post.likes_count)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [commentText, setCommentText] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)

  const handleLike = async () => {
    try {
      const res = await workoutsApi.like(post.id)
      setLiked(res.data.liked)
      setLikeCount(res.data.likes_count)
    } catch (e) {
      console.error(e)
    }
  }

  const toggleComments = async () => {
    if (!showComments && comments.length === 0) {
      setLoadingComments(true)
      try {
        const res = await workoutsApi.getComments(post.id)
        setComments(res.data)
      } catch (e) { console.error(e) }
      setLoadingComments(false)
    }
    setShowComments(v => !v)
  }

  const submitComment = async (e) => {
    e.preventDefault()
    if (!commentText.trim()) return
    try {
      const res = await workoutsApi.addComment(post.id, commentText.trim())
      setComments(c => [...c, res.data])
      setCommentText('')
    } catch (e) { console.error(e) }
  }

  const timeAgo = post.completed_at
    ? formatDistanceToNow(new Date(post.completed_at), { addSuffix: true })
    : 'recently'

  return (
    <article className="card animate-fade-in">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <Link to={`/profile/${post.user_id}`}>
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center text-white font-bold text-sm">
              {post.username[0].toUpperCase()}
            </div>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <Link to={`/profile/${post.user_id}`} className="font-semibold text-white hover:text-accent-light transition-colors">
                {post.username}
              </Link>
              <LevelBadge level={post.user_level} />
            </div>
            <p className="text-xs text-muted">{timeAgo}</p>
          </div>
        </div>
      </div>

      {post.title && (
        <h3 className="font-semibold text-white mb-2">{post.title}</h3>
      )}

      <div className="grid grid-cols-3 gap-2 mb-3">
        <Stat label="Volume" value={`${(post.total_volume || 0).toLocaleString()} kg`} />
        <Stat label="Duration" value={post.duration_minutes ? `${post.duration_minutes}m` : '—'} />
        <Stat label="XP Earned" value={`+${post.xp_earned || 0}`} accent />
      </div>

      {post.exercise_names?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {post.exercise_names.map((name) => (
            <span key={name} className="text-xs bg-surface border border-border px-2 py-0.5 rounded-lg text-gray-300">
              {name}
            </span>
          ))}
          {post.set_count > 0 && (
            <span className="text-xs text-muted ml-auto">{post.set_count} sets</span>
          )}
        </div>
      )}

      <div className="flex items-center gap-4 pt-2 border-t border-border">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 text-sm transition-colors ${liked ? 'text-red-400' : 'text-muted hover:text-red-400'}`}
        >
          <svg className="w-4 h-4" fill={liked ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          {likeCount > 0 && <span>{likeCount}</span>}
        </button>

        <button
          onClick={toggleComments}
          className="flex items-center gap-1.5 text-sm text-muted hover:text-accent-light transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
          Comment
        </button>
      </div>

      {showComments && (
        <div className="mt-3 space-y-2 animate-fade-in">
          {loadingComments ? (
            <p className="text-sm text-muted">Loading...</p>
          ) : comments.map(c => (
            <div key={c.id} className="flex gap-2">
              <div className="w-6 h-6 rounded-full bg-accent flex-shrink-0 flex items-center justify-center text-white text-xs font-bold">
                {c.username[0].toUpperCase()}
              </div>
              <div className="bg-surface rounded-xl px-3 py-1.5 flex-1">
                <span className="text-xs font-semibold text-accent-light mr-2">{c.username}</span>
                <span className="text-sm text-gray-300">{c.content}</span>
              </div>
            </div>
          ))}
          <form onSubmit={submitComment} className="flex gap-2 mt-2">
            <input
              className="input py-2 text-sm flex-1"
              placeholder="Add a comment..."
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
            />
            <button type="submit" className="btn-primary py-2 px-3 text-sm">Post</button>
          </form>
        </div>
      )}
    </article>
  )
}

function Stat({ label, value, accent }) {
  return (
    <div className="bg-surface rounded-xl p-2 text-center">
      <p className={`text-sm font-bold ${accent ? 'text-accent-light' : 'text-white'}`}>{value}</p>
      <p className="text-xs text-muted mt-0.5">{label}</p>
    </div>
  )
}
