import React, { useState, useEffect } from 'react'
import { analyticsApi } from '../api'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function volumeColor(volume) {
  if (!volume || volume === 0) return null
  if (volume < 2000)  return 'rgba(124,58,237,0.35)'
  if (volume < 5000)  return 'rgba(124,58,237,0.55)'
  if (volume < 10000) return 'rgba(124,58,237,0.75)'
  return 'rgba(124,58,237,0.95)'
}

export default function WorkoutCalendar() {
  const today = new Date()
  const [year, setYear]   = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth() + 1) // 1-indexed
  const [data, setData]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    analyticsApi.getCalendar(year, month)
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [year, month])

  const prev = () => {
    if (month === 1) { setYear(y => y - 1); setMonth(12) }
    else setMonth(m => m - 1)
  }
  const next = () => {
    if (month === 12) { setYear(y => y + 1); setMonth(1) }
    else setMonth(m => m + 1)
  }
  const isCurrentMonth = year === today.getFullYear() && month === today.getMonth() + 1

  // Build calendar grid
  const firstDay = new Date(year, month - 1, 1).getDay() // 0=Sun
  const daysInMonth = new Date(year, month, 0).getDate()

  const workoutByDate = {}
  if (data?.days) {
    for (const d of data.days) {
      const dayNum = parseInt(d.date.split('-')[2], 10)
      workoutByDate[dayNum] = d
    }
  }

  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-white">{MONTHS[month - 1]} {year}</h3>
          {data?.streak > 0 && (
            <p className="text-xs text-amber-400 font-medium mt-0.5">
              🔥 {data.streak}-day streak
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={prev}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-card transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
            </svg>
          </button>
          <button
            onClick={next}
            disabled={isCurrentMonth}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-muted hover:text-white hover:bg-card transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
            </svg>
          </button>
        </div>
      </div>

      {/* Day labels */}
      <div className="grid grid-cols-7 mb-1">
        {DAYS.map(d => (
          <div key={d} className="text-center text-xs text-muted font-medium py-1">{d}</div>
        ))}
      </div>

      {/* Calendar grid */}
      {loading ? (
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-lg bg-surface animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} />
            const workout = workoutByDate[day]
            const isToday = isCurrentMonth && day === today.getDate()
            const color = workout ? volumeColor(workout.volume) : null

            return (
              <div
                key={day}
                title={workout ? `${(workout.volume || 0).toLocaleString(undefined, {maximumFractionDigits:0})} kg` : undefined}
                className={`aspect-square rounded-lg flex items-center justify-center text-xs font-semibold relative transition-all
                  ${isToday ? 'ring-1 ring-accent-light' : ''}
                  ${workout ? 'text-white cursor-default' : 'text-muted'}
                `}
                style={{ backgroundColor: color || '#1a1a28' }}
              >
                {day}
                {workout && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white/60" />
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-2 mt-3">
        <span className="text-xs text-muted">Less</span>
        <div className="flex gap-1">
          {['rgba(124,58,237,0.25)','rgba(124,58,237,0.45)','rgba(124,58,237,0.65)','rgba(124,58,237,0.85)'].map((c, i) => (
            <div key={i} className="w-4 h-4 rounded-sm" style={{ backgroundColor: c }} />
          ))}
        </div>
        <span className="text-xs text-muted">More</span>
        <span className="ml-auto text-xs text-muted">{data?.days?.length ?? 0} day{data?.days?.length !== 1 ? 's' : ''} this month</span>
      </div>
    </div>
  )
}
