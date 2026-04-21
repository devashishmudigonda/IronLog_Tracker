import React from 'react'

const LEVEL_CONFIG = {
  Rookie:       { color: '#9ca3af', bg: '#1f2937', icon: '🔰' },
  Amateur:      { color: '#60a5fa', bg: '#1e3a5f', icon: '⚡' },
  Intermediate: { color: '#34d399', bg: '#064e3b', icon: '💪' },
  Advanced:     { color: '#a78bfa', bg: '#2e1065', icon: '🔥' },
  Elite:        { color: '#f59e0b', bg: '#451a03', icon: '👑' },
  Legend:       { color: '#ef4444', bg: '#450a0a', icon: '🏆' },
}

export default function LevelBadge({ level, size = 'sm' }) {
  const cfg = LEVEL_CONFIG[level] || LEVEL_CONFIG.Rookie
  const sizeClasses = size === 'lg' ? 'text-sm px-3 py-1.5 gap-1.5' : 'text-xs px-2 py-0.5 gap-1'

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold ${sizeClasses}`}
      style={{ color: cfg.color, backgroundColor: cfg.bg, border: `1px solid ${cfg.color}30` }}
    >
      <span>{cfg.icon}</span>
      <span>{level}</span>
    </span>
  )
}

export function LevelProgressBar({ xp, level, nextLevelXp }) {
  const thresholds = { Rookie: 0, Amateur: 500, Intermediate: 2000, Advanced: 6000, Elite: 15000, Legend: 40000 }
  const prev = thresholds[level] ?? 0
  const next = nextLevelXp === 9007199254740991 ? prev + 1 : nextLevelXp
  const range = next - prev
  const earned = xp - prev
  const pct = range > 0 ? Math.min(100, (earned / range) * 100) : 100
  const cfg = LEVEL_CONFIG[level] || LEVEL_CONFIG.Rookie

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-muted">
        <span>{xp.toLocaleString()} XP</span>
        {nextLevelXp !== 9007199254740991 && <span>{nextLevelXp.toLocaleString()} XP</span>}
      </div>
      <div className="h-2 bg-surface rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: cfg.color }}
        />
      </div>
    </div>
  )
}
