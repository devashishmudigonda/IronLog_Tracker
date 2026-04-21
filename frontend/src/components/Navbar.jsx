import React from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { workoutsApi } from '../api'

export default function Navbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const startWorkout = async () => {
    try {
      const res = await workoutsApi.create({ title: null, is_public: true })
      navigate(`/workout/${res.data.id}`)
    } catch (e) {
      console.error(e)
    }
  }

  const isActive = (path) => location.pathname === path

  return (
    <nav className="sticky top-0 z-40 bg-surface border-b border-border">
      <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold tracking-tight">
          <span className="text-accent">Iron</span>
          <span className="text-white">Log</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isActive('/') ? 'bg-card text-white' : 'text-muted hover:text-white'}`}
          >
            Feed
          </Link>
          <Link
            to="/explore"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isActive('/explore') ? 'bg-card text-white' : 'text-muted hover:text-white'}`}
          >
            Explore
          </Link>

          <button
            onClick={startWorkout}
            className="btn-primary text-sm py-1.5 px-4 flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Start
          </button>

          {user && (
            <div className="relative group">
              <Link to={`/profile/${user.id}`} className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white text-sm font-bold">
                  {user.username[0].toUpperCase()}
                </div>
              </Link>
              <div className="absolute right-0 mt-1 w-40 bg-card border border-border rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <Link to={`/profile/${user.id}`} className="block px-4 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-surface rounded-t-xl">
                  Profile
                </Link>
                <button onClick={logout} className="block w-full text-left px-4 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-surface rounded-b-xl">
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
