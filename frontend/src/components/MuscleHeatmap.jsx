import React, { useMemo } from 'react'

// Maps DB muscle names → SVG region IDs
const MUSCLE_TO_REGIONS = {
  'Pectorals':            ['chest'],
  'Upper Pectorals':      ['chest'],
  'Lower Pectorals':      ['chest'],
  'Rectus Abdominis':     ['abs'],
  'Transverse Abdominis': ['abs'],
  'Core':                 ['abs'],
  'Lower Abs':            ['abs'],
  'Obliques':             ['obliques'],
  'Deltoids':             ['front_delts', 'rear_delts'],
  'Front Deltoids':       ['front_delts'],
  'Lateral Deltoids':     ['front_delts', 'rear_delts'],
  'All Deltoid Heads':    ['front_delts', 'rear_delts'],
  'Biceps':               ['biceps'],
  'Biceps Long Head':     ['biceps'],
  'Biceps Short Head':    ['biceps'],
  'Brachialis':           ['biceps'],
  'Brachioradialis':      ['forearms'],
  'Quadriceps':           ['quads'],
  'Hip Flexors':          ['quads'],
  'Lats':                 ['lats'],
  'Rhomboids':            ['rhomboids'],
  'Traps':                ['traps'],
  'Erector Spinae':       ['lower_back'],
  'Rear Deltoids':        ['rear_delts'],
  'Rotator Cuff':         ['rear_delts'],
  'Triceps':              ['triceps'],
  'Triceps Long Head':    ['triceps'],
  'Triceps Lateral Head': ['triceps'],
  'Hamstrings':           ['hamstrings'],
  'Glutes':               ['glutes'],
  'Calves':               ['calves'],
}

// Which regions live on front vs back
const FRONT_REGIONS = new Set(['chest', 'abs', 'obliques', 'front_delts', 'biceps', 'forearms', 'quads', 'calves'])
const BACK_REGIONS  = new Set(['traps', 'rear_delts', 'lats', 'rhomboids', 'lower_back', 'triceps', 'hamstrings', 'glutes', 'calves'])

function intensityColor(count, maxCount) {
  if (!count) return null
  const t = Math.min(count / Math.max(maxCount, 1), 1)
  const alpha = 0.35 + t * 0.55
  // Cool → warm gradient: blue(low) → orange → red(high)
  if (t < 0.4) return `rgba(251, 146, 60, ${alpha})`   // orange
  if (t < 0.7) return `rgba(239, 68,  68, ${alpha})`   // red
  return             `rgba(220, 38,  38, ${alpha + 0.1})` // deep red
}

function buildRegionMap(muscles) {
  const counts = {}
  for (const { name, count } of muscles) {
    const regions = MUSCLE_TO_REGIONS[name] || []
    for (const r of regions) {
      counts[r] = (counts[r] || 0) + count
    }
  }
  return counts
}

// ─── FRONT SVG ──────────────────────────────────────────────────────────────
function FrontBody({ regionCounts, maxCount }) {
  const c = (id) => intensityColor(regionCounts[id], maxCount)
  const base = '#1e293b'
  const outline = '#334155'
  const skin = '#293548'

  return (
    <svg viewBox="0 0 140 370" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* ── silhouette base ── */}
      {/* head */}
      <ellipse cx="70" cy="28" rx="20" ry="24" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* neck */}
      <rect x="63" y="50" width="14" height="14" rx="3" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* torso */}
      <path d="M30 66 Q70 60 110 66 L114 170 Q70 178 26 170 Z" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* hips */}
      <path d="M34 168 Q70 176 106 168 L108 200 Q70 208 32 200 Z" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* left upper arm */}
      <rect x="13" y="68" width="15" height="52" rx="7" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* right upper arm */}
      <rect x="112" y="68" width="15" height="52" rx="7" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* left forearm */}
      <rect x="10" y="122" width="13" height="44" rx="6" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* right forearm */}
      <rect x="117" y="122" width="13" height="44" rx="6" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* left upper leg */}
      <rect x="32" y="200" width="30" height="90" rx="15" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* right upper leg */}
      <rect x="78" y="200" width="30" height="90" rx="15" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* left lower leg */}
      <rect x="35" y="291" width="24" height="68" rx="12" fill={skin} stroke={outline} strokeWidth="1"/>
      {/* right lower leg */}
      <rect x="81" y="291" width="24" height="68" rx="12" fill={skin} stroke={outline} strokeWidth="1"/>

      {/* ── muscle overlays ── */}
      {/* CHEST */}
      {c('chest') && <path d="M44,72 Q70,65 96,72 L98,112 Q70,118 42,112 Z" fill={c('chest')} rx="6"/>}
      {/* FRONT DELTOIDS */}
      {c('front_delts') && <>
        <ellipse cx="28" cy="82" rx="15" ry="12" fill={c('front_delts')}/>
        <ellipse cx="112" cy="82" rx="15" ry="12" fill={c('front_delts')}/>
      </>}
      {/* ABS */}
      {c('abs') && <>
        <rect x="55" y="112" width="30" height="18" rx="5" fill={c('abs')}/>
        <rect x="55" y="132" width="30" height="18" rx="5" fill={c('abs')}/>
        <rect x="55" y="152" width="30" height="14" rx="5" fill={c('abs')}/>
      </>}
      {/* OBLIQUES */}
      {c('obliques') && <>
        <path d="M44,112 L36,166 L55,170 L55,112 Z" fill={c('obliques')}/>
        <path d="M96,112 L104,166 L85,170 L85,112 Z" fill={c('obliques')}/>
      </>}
      {/* BICEPS */}
      {c('biceps') && <>
        <rect x="14" y="70" width="13" height="48" rx="6" fill={c('biceps')}/>
        <rect x="113" y="70" width="13" height="48" rx="6" fill={c('biceps')}/>
      </>}
      {/* FOREARMS */}
      {c('forearms') && <>
        <rect x="11" y="122" width="11" height="42" rx="5" fill={c('forearms')}/>
        <rect x="118" y="122" width="11" height="42" rx="5" fill={c('forearms')}/>
      </>}
      {/* QUADS */}
      {c('quads') && <>
        <rect x="33" y="202" width="28" height="86" rx="14" fill={c('quads')}/>
        <rect x="79" y="202" width="28" height="86" rx="14" fill={c('quads')}/>
      </>}
      {/* CALVES (front) */}
      {c('calves') && <>
        <rect x="36" y="292" width="22" height="64" rx="11" fill={c('calves')}/>
        <rect x="82" y="292" width="22" height="64" rx="11" fill={c('calves')}/>
      </>}

      {/* ── region labels on hover via title ── */}
      <text x="70" y="368" textAnchor="middle" fontSize="9" fill="#64748b">FRONT</text>
    </svg>
  )
}

// ─── BACK SVG ───────────────────────────────────────────────────────────────
function BackBody({ regionCounts, maxCount }) {
  const c = (id) => intensityColor(regionCounts[id], maxCount)
  const skin = '#293548'
  const outline = '#334155'

  return (
    <svg viewBox="0 0 140 370" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* silhouette */}
      <ellipse cx="70" cy="28" rx="20" ry="24" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="63" y="50" width="14" height="14" rx="3" fill={skin} stroke={outline} strokeWidth="1"/>
      <path d="M30 66 Q70 60 110 66 L114 170 Q70 178 26 170 Z" fill={skin} stroke={outline} strokeWidth="1"/>
      <path d="M34 168 Q70 176 106 168 L108 200 Q70 208 32 200 Z" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="13" y="68" width="15" height="52" rx="7" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="112" y="68" width="15" height="52" rx="7" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="10" y="122" width="13" height="44" rx="6" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="117" y="122" width="13" height="44" rx="6" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="32" y="200" width="30" height="90" rx="15" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="78" y="200" width="30" height="90" rx="15" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="35" y="291" width="24" height="68" rx="12" fill={skin} stroke={outline} strokeWidth="1"/>
      <rect x="81" y="291" width="24" height="68" rx="12" fill={skin} stroke={outline} strokeWidth="1"/>

      {/* TRAPS */}
      {c('traps') && <path d="M44,64 Q70,56 96,64 L98,94 Q70,100 42,94 Z" fill={c('traps')}/>}
      {/* REAR DELTS */}
      {c('rear_delts') && <>
        <ellipse cx="28" cy="82" rx="15" ry="12" fill={c('rear_delts')}/>
        <ellipse cx="112" cy="82" rx="15" ry="12" fill={c('rear_delts')}/>
      </>}
      {/* LATS */}
      {c('lats') && <>
        <path d="M30,82 L24,158 L50,164 L50,82 Z" fill={c('lats')}/>
        <path d="M110,82 L116,158 L90,164 L90,82 Z" fill={c('lats')}/>
      </>}
      {/* RHOMBOIDS */}
      {c('rhomboids') && <rect x="50" y="90" width="40" height="32" rx="5" fill={c('rhomboids')}/>}
      {/* LOWER BACK */}
      {c('lower_back') && <rect x="52" y="122" width="36" height="44" rx="5" fill={c('lower_back')}/>}
      {/* TRICEPS */}
      {c('triceps') && <>
        <rect x="14" y="70" width="13" height="48" rx="6" fill={c('triceps')}/>
        <rect x="113" y="70" width="13" height="48" rx="6" fill={c('triceps')}/>
      </>}
      {/* GLUTES */}
      {c('glutes') && <>
        <ellipse cx="47" cy="192" rx="18" ry="16" fill={c('glutes')}/>
        <ellipse cx="93" cy="192" rx="18" ry="16" fill={c('glutes')}/>
      </>}
      {/* HAMSTRINGS */}
      {c('hamstrings') && <>
        <rect x="33" y="202" width="28" height="86" rx="14" fill={c('hamstrings')}/>
        <rect x="79" y="202" width="28" height="86" rx="14" fill={c('hamstrings')}/>
      </>}
      {/* CALVES (back) */}
      {c('calves') && <>
        <rect x="36" y="292" width="22" height="64" rx="11" fill={c('calves')}/>
        <rect x="82" y="292" width="22" height="64" rx="11" fill={c('calves')}/>
      </>}

      <text x="70" y="368" textAnchor="middle" fontSize="9" fill="#64748b">BACK</text>
    </svg>
  )
}

// ─── PUBLIC COMPONENT ───────────────────────────────────────────────────────
export default function MuscleHeatmap({ muscles = [], title = 'Muscles Worked' }) {
  const { regionCounts, maxCount, activeMuscles } = useMemo(() => {
    const regionCounts = buildRegionMap(muscles)
    const maxCount = Math.max(...Object.values(regionCounts), 1)
    const activeMuscles = muscles.filter(m => m.count > 0).sort((a, b) => b.count - a.count)
    return { regionCounts, maxCount, activeMuscles }
  }, [muscles])

  if (muscles.length === 0) {
    return (
      <div className="card">
        <p className="text-sm font-semibold text-white mb-1">{title}</p>
        <p className="text-xs text-muted">No muscle data yet</p>
      </div>
    )
  }

  return (
    <div className="card">
      <p className="text-sm font-semibold text-white mb-3">{title}</p>

      <div className="flex gap-2 justify-center mb-3">
        <div className="w-[120px] h-[315px]">
          <FrontBody regionCounts={regionCounts} maxCount={maxCount} />
        </div>
        <div className="w-[120px] h-[315px]">
          <BackBody regionCounts={regionCounts} maxCount={maxCount} />
        </div>
      </div>

      {/* legend */}
      <div className="flex flex-wrap gap-1.5 mt-2">
        {activeMuscles.slice(0, 10).map(m => {
          const t = Math.min(m.count / maxCount, 1)
          const alpha = Math.round((0.35 + t * 0.55) * 100)
          return (
            <span
              key={m.name}
              className="text-xs px-2 py-0.5 rounded-full border"
              style={{
                backgroundColor: `rgba(239,68,68,${(0.35 + t * 0.55).toFixed(2)})`,
                borderColor: `rgba(239,68,68,0.4)`,
                color: '#fff',
              }}
            >
              {m.name} ×{m.count}
            </span>
          )
        })}
      </div>

      {/* intensity scale */}
      <div className="flex items-center gap-2 mt-3">
        <span className="text-xs text-muted">Low</span>
        <div className="flex-1 h-2 rounded-full" style={{
          background: 'linear-gradient(to right, rgba(251,146,60,0.35), rgba(220,38,38,0.9))'
        }}/>
        <span className="text-xs text-muted">High</span>
      </div>
    </div>
  )
}
