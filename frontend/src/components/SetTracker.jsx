import React, { useState } from 'react'
import { setsApi } from '../api'

export default function SetTracker({ workoutExerciseId, sets, onSetAdded, onSetCompleted, onSetDeleted }) {
  const [reps, setReps] = useState('')
  const [weight, setWeight] = useState('')
  const [adding, setAdding] = useState(false)

  const handleAddSet = async () => {
    if (!reps && !weight) return
    setAdding(true)
    try {
      const res = await setsApi.add(workoutExerciseId, {
        reps: reps ? parseInt(reps) : null,
        weight: weight ? parseFloat(weight) : null,
      })
      onSetAdded(res.data)
      setReps('')
      setWeight('')
    } catch (e) {
      console.error(e)
    }
    setAdding(false)
  }

  const handleComplete = async (set) => {
    if (set.is_completed) return
    try {
      const res = await setsApi.complete(set.id)
      onSetCompleted(set.id, res.data.total_volume)
    } catch (e) {
      console.error(e)
    }
  }

  const handleDelete = async (setId) => {
    try {
      await setsApi.delete(setId)
      onSetDeleted(setId)
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="space-y-2 mt-2">
      {sets.length > 0 && (
        <div className="grid grid-cols-[2rem_1fr_1fr_2rem_2rem] gap-2 px-2 mb-1">
          <span className="text-xs text-muted text-center">#</span>
          <span className="text-xs text-muted text-center">Reps</span>
          <span className="text-xs text-muted text-center">kg</span>
          <span />
          <span />
        </div>
      )}

      {sets.map((set) => (
        <SetRow
          key={set.id}
          set={set}
          onComplete={() => handleComplete(set)}
          onDelete={() => handleDelete(set.id)}
        />
      ))}

      <div className="flex gap-2 mt-2">
        <input
          type="number"
          className="input py-2 text-center text-sm"
          placeholder="Reps"
          value={reps}
          onChange={e => setReps(e.target.value)}
          min="1"
        />
        <input
          type="number"
          className="input py-2 text-center text-sm"
          placeholder="kg"
          value={weight}
          onChange={e => setWeight(e.target.value)}
          min="0"
          step="0.5"
        />
        <button
          onClick={handleAddSet}
          disabled={adding || (!reps && !weight)}
          className="flex-shrink-0 w-10 h-10 rounded-xl bg-surface border border-border hover:border-accent text-muted hover:text-accent transition-all disabled:opacity-40 flex items-center justify-center"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>
    </div>
  )
}

function SetRow({ set, onComplete, onDelete }) {
  return (
    <div className={`grid grid-cols-[2rem_1fr_1fr_2rem_2rem] gap-2 items-center px-2 py-1.5 rounded-xl transition-all ${
      set.is_completed ? 'bg-green/10 border border-green/30' : 'bg-surface'
    }`}>
      <span className="text-xs text-muted text-center">{set.set_number}</span>
      <span className="text-sm font-semibold text-white text-center">
        {set.reps ?? '—'}
      </span>
      <span className="text-sm font-semibold text-white text-center">
        {set.weight != null ? set.weight : '—'}
      </span>
      <button
        onClick={onComplete}
        disabled={set.is_completed}
        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
          set.is_completed
            ? 'bg-green/20 text-green cursor-default'
            : 'border border-border text-muted hover:border-green hover:text-green'
        }`}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </button>
      <button
        onClick={onDelete}
        className="w-7 h-7 rounded-full flex items-center justify-center text-muted hover:text-red transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}
