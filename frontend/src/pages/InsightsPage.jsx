import React from 'react'
import { motion } from 'framer-motion'
import { BarChart3, TrendingUp, Layers, Zap, Brain, Target } from 'lucide-react'
import { useApp } from '../hooks/useAppContext.jsx'

const CLUSTER_COLORS = ['#00e5ff', '#7c3aed', '#00ffa3', '#ffb300', '#ff6b6b', '#a78bfa']
const CLUSTER_NAMES = ['Core ML', 'Computer Vision', 'Regularization', 'Transformers', 'Optimization', 'Misc']

// ── Bar chart for concept frequency ──────────────────────────────
function FrequencyChart({ concepts }) {
  const top = [...concepts].sort((a, b) => b.frequency - a.frequency).slice(0, 8)
  const max = top[0]?.frequency || 1

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-5">
        <TrendingUp className="w-4 h-4 text-accent-cyan" />
        <h3 className="font-display font-semibold text-text-primary">Concept Frequency</h3>
      </div>
      <div className="space-y-3">
        {top.map((c, i) => (
          <div key={c.id} className="flex items-center gap-3">
            <span className="text-text-secondary text-xs font-body w-36 truncate">{c.name}</span>
            <div className="flex-1 h-2 rounded-full bg-border overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length] }}
                initial={{ width: 0 }}
                animate={{ width: `${(c.frequency / max) * 100}%` }}
                transition={{ duration: 0.8, delay: i * 0.08, ease: 'easeOut' }}
              />
            </div>
            <span className="text-text-muted text-xs font-mono w-6 text-right">{c.frequency}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Cluster breakdown donut ───────────────────────────────────────
function ClusterBreakdown({ concepts }) {
  const clusterCounts = concepts.reduce((acc, c) => {
    acc[c.cluster] = (acc[c.cluster] || 0) + 1
    return acc
  }, {})

  const total = concepts.length
  let cumulative = 0

  const segments = Object.entries(clusterCounts).map(([cluster, count]) => {
    const pct = count / total
    const seg = { cluster: Number(cluster), count, pct, start: cumulative }
    cumulative += pct
    return seg
  })

  const R = 70, C = 90
  const circumference = 2 * Math.PI * R

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-5">
        <Layers className="w-4 h-4 text-violet-400" />
        <h3 className="font-display font-semibold text-text-primary">Cluster Distribution</h3>
      </div>
      <div className="flex items-center gap-6">
        {/* SVG donut */}
        <div className="relative flex-shrink-0">
          <svg width={C * 2} height={C * 2} viewBox={`0 0 ${C * 2} ${C * 2}`}>
            {/* Background circle */}
            <circle cx={C} cy={C} r={R} fill="none" stroke="#1a2535" strokeWidth="16" />
            {/* Segments */}
            {segments.map((seg, i) => (
              <motion.circle
                key={i}
                cx={C} cy={C} r={R}
                fill="none"
                stroke={CLUSTER_COLORS[seg.cluster % CLUSTER_COLORS.length]}
                strokeWidth="16"
                strokeDasharray={`${seg.pct * circumference} ${circumference}`}
                strokeDashoffset={-seg.start * circumference}
                strokeLinecap="round"
                transform={`rotate(-90 ${C} ${C})`}
                style={{ filter: `drop-shadow(0 0 4px ${CLUSTER_COLORS[seg.cluster % CLUSTER_COLORS.length]}60)` }}
                initial={{ strokeDasharray: `0 ${circumference}` }}
                animate={{ strokeDasharray: `${seg.pct * circumference} ${circumference}` }}
                transition={{ duration: 1, delay: i * 0.15, ease: 'easeOut' }}
              />
            ))}
            <text x={C} y={C - 6} textAnchor="middle" fill="#e8edf5" fontSize="22" fontFamily="Syne" fontWeight="700">
              {total}
            </text>
            <text x={C} y={C + 14} textAnchor="middle" fill="#6b7d94" fontSize="11" fontFamily="DM Sans">
              concepts
            </text>
          </svg>
        </div>
        {/* Legend */}
        <div className="space-y-2 flex-1">
          {segments.map((seg) => (
            <div key={seg.cluster} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ background: CLUSTER_COLORS[seg.cluster % CLUSTER_COLORS.length] }} />
                <span className="text-text-secondary text-xs">{CLUSTER_NAMES[seg.cluster] || `Cluster ${seg.cluster + 1}`}</span>
              </div>
              <span className="text-text-muted text-xs font-mono">{seg.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Importance ranking ────────────────────────────────────────────
function ImportanceRanking({ concepts }) {
  const top = [...concepts].sort((a, b) => b.importance - a.importance).slice(0, 6)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-5">
        <Target className="w-4 h-4 text-emerald-400" />
        <h3 className="font-display font-semibold text-text-primary">Importance Ranking</h3>
      </div>
      <div className="space-y-3">
        {top.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            className="flex items-center gap-3"
          >
            <span className="text-text-muted font-mono text-xs w-5 text-right">{i + 1}</span>
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
              style={{
                background: `${CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length]}15`,
                color: CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length],
                border: `1px solid ${CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length]}25`
              }}
            >
              {c.name[0]}
            </div>
            <span className="text-text-primary text-sm flex-1 truncate">{c.name}</span>
            <div className="flex items-center gap-1.5">
              <div className="w-16 h-1.5 rounded-full bg-border overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: CLUSTER_COLORS[c.cluster % CLUSTER_COLORS.length] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${c.importance * 100}%` }}
                  transition={{ duration: 0.7, delay: i * 0.08 }}
                />
              </div>
              <span className="text-text-muted text-xs font-mono w-8 text-right">
                {Math.round(c.importance * 100)}%
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

// ── Summary stat cards ────────────────────────────────────────────
function SummaryCards({ concepts }) {
  const clusters = [...new Set(concepts.map((c) => c.cluster))].length
  const avgImportance = (concepts.reduce((s, c) => s + c.importance, 0) / concepts.length * 100).toFixed(0)
  const topCluster = Object.entries(
    concepts.reduce((acc, c) => { acc[c.cluster] = (acc[c.cluster] || 0) + 1; return acc }, {})
  ).sort(([, a], [, b]) => b - a)[0]

  const cards = [
    { icon: Brain, label: 'Total Concepts', value: concepts.length, color: '#00e5ff', sub: 'Extracted by NLP' },
    { icon: Layers, label: 'Knowledge Clusters', value: clusters, color: '#7c3aed', sub: 'By k-means clustering' },
    { icon: TrendingUp, label: 'Avg. Importance', value: `${avgImportance}%`, color: '#00ffa3', sub: 'Semantic weight score' },
    {
      icon: Zap,
      label: 'Dominant Cluster',
      value: CLUSTER_NAMES[topCluster?.[0]] || '—',
      color: '#ffb300',
      sub: `${topCluster?.[1]} concepts`,
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {cards.map(({ icon: Icon, label, value, color, sub }, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
          className="card"
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center mb-4"
            style={{ background: `${color}12`, border: `1px solid ${color}22` }}
          >
            <Icon className="w-4 h-4" style={{ color }} />
          </div>
          <div className="font-display font-bold text-2xl text-text-primary mb-0.5">{value}</div>
          <div className="text-text-secondary text-xs font-body">{label}</div>
          <div className="text-text-muted text-xs font-mono mt-0.5">{sub}</div>
        </motion.div>
      ))}
    </div>
  )
}

export default function InsightsPage() {
  const { concepts } = useApp()

  return (
    <div className="min-h-screen bg-void px-6 py-8">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-72 h-72 bg-emerald-500/3 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/3 w-64 h-64 bg-accent-cyan/3 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto relative">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            <span className="text-emerald-400 text-sm font-mono">ML Analytics</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl text-text-primary">
            Learning Insights
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            Frequency analysis · importance scoring · cluster detection — all powered by ML
          </p>
        </motion.div>

        <SummaryCards concepts={concepts} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
            <FrequencyChart concepts={concepts} />
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
            <ClusterBreakdown concepts={concepts} />
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <ImportanceRanking concepts={concepts} />
        </motion.div>

        {/* ML pipeline note */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-6 card border-dashed"
        >
          <p className="text-text-muted text-xs font-mono">
            <span className="text-accent-cyan">ML Pipeline:</span>{' '}
            Text → sentence-transformers embeddings → FAISS similarity search →
            scikit-learn KMeans clustering → TF-IDF frequency scoring → importance ranking
          </p>
        </motion.div>
      </div>
    </div>
  )
}
