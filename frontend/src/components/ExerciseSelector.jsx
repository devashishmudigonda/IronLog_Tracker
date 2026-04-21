import React, { useState, useEffect, useMemo } from 'react'
import { exercisesApi } from '../api'

const CATEGORIES = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core']

const CATEGORY_COLORS = {
  Chest: '#ef4444', Back: '#3b82f6', Legs: '#22c55e',
  Shoulders: '#f59e0b', Arms: '#a78bfa', Core: '#06b6d4',
}

export default function ExerciseSelector({ onAdd, onClose }) {
  const [exercises, setExercises] = useState([])
  const [selected, setSelected] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showSupersetDialog, setShowSupersetDialog] = useState(false)

  useEffect(() => {
    exercisesApi.list().then(res => setExercises(res.data)).catch(console.error)
  }, [])

  const filtered = useMemo(() => {
    return exercises.filter(ex => {
      const matchCat = category === 'All' || ex.category === category
      const matchSearch = ex.name.toLowerCase().includes(search.toLowerCase())
      return matchCat && matchSearch
    })
  }, [exercises, category, search])

  const toggle = (ex) => {
    setSelected(prev =>
      prev.find(s => s.id === ex.id)
        ? prev.filter(s => s.id !== ex.id)
        : [...prev, ex]
    )
  }

  const handleAdd = () => {
    if (selected.length === 0) return
    if (selected.length > 1) {
      setShowSupersetDialog(true)
    } else {
      onAdd(selected.map(s => s.id), false)
    }
  }

  if (showSupersetDialog) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 animate-fade-in">
        <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full mx-4 animate-slide-up">
          <h3 className="text-lg font-bold text-white mb-2">Add as Superset?</h3>
          <p className="text-muted text-sm mb-4">
            You selected {selected.length} exercises. Add them as a superset or as separate exercises?
          </p>
          <div className="space-y-2 mb-4">
            {selected.map(ex => (
              <div key={ex.id} className="flex items-center gap-2 text-sm text-gray-300">
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: CATEGORY_COLORS[ex.category] || '#9ca3af' }}
                />
                {ex.name}
              </div>
            ))}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => onAdd(selected.map(s => s.id), true)}
              className="flex-1 btn-primary"
            >
              Superset
            </button>
            <button
              onClick={() => onAdd(selected.map(s => s.id), false)}
              className="flex-1 btn-ghost"
            >
              Separate
            </button>
          </div>
          <button
            onClick={() => setShowSupersetDialog(false)}
            className="w-full mt-2 text-sm text-muted hover:text-white transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg animate-fade-in">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface">
        <h2 className="text-lg font-bold">Select Exercises</h2>
        <button onClick={onClose} className="text-muted hover:text-white transition-colors">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="px-4 py-3 space-y-3 border-b border-border">
        <input
          className="input"
          placeholder="Search exercises..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          autoFocus
        />
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`flex-shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                category === cat
                  ? 'bg-accent text-white border-accent'
                  : 'text-muted border-border hover:border-accent-light hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-2">
        {filtered.map(ex => {
          const isSelected = selected.some(s => s.id === ex.id)
          const muscles = (() => {
            try { return JSON.parse(ex.muscle_groups) } catch { return [] }
          })()
          return (
            <button
              key={ex.id}
              onClick={() => toggle(ex)}
              className={`w-full flex items-center gap-3 p-3 rounded-xl mb-1.5 text-left transition-all ${
                isSelected ? 'bg-accent/20 border border-accent' : 'hover:bg-card border border-transparent'
              }`}
            >
              <div
                className="w-1 h-10 rounded-full flex-shrink-0"
                style={{ backgroundColor: CATEGORY_COLORS[ex.category] || '#9ca3af' }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{ex.name}</p>
                <p className="text-xs text-muted truncate">{muscles.join(', ')}</p>
              </div>
              <span
                className="text-xs px-2 py-0.5 rounded-full flex-shrink-0"
                style={{
                  color: CATEGORY_COLORS[ex.category] || '#9ca3af',
                  backgroundColor: `${CATEGORY_COLORS[ex.category] || '#9ca3af'}15`
                }}
              >
                {ex.category}
              </span>
              {isSelected && (
                <svg className="w-5 h-5 text-accent flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          )
        })}
      </div>

      <div className="px-4 py-3 border-t border-border bg-surface">
        <button
          onClick={handleAdd}
          disabled={selected.length === 0}
          className="btn-primary w-full disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {selected.length === 0 ? 'Select exercises' : `Add ${selected.length} exercise${selected.length > 1 ? 's' : ''}`}
        </button>
      </div>
    </div>
  )
}
