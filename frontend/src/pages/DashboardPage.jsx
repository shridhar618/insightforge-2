import React, { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import {
  Upload, FileText, Brain, Network, HelpCircle,
  BarChart3, CheckCircle, ChevronRight,
  X, AlertCircle, Zap, Sparkles
} from 'lucide-react'
import { useApp } from '../hooks/useAppContext.jsx'
import toast from 'react-hot-toast'

// Processing step labels mapped to progress %
const PROCESSING_STEPS = [
  { label: 'Parsing document…', pct: 15 },
  { label: 'Extracting concepts with NLP…', pct: 40 },
  { label: 'Computing embeddings…', pct: 65 },
  { label: 'Clustering knowledge map…', pct: 80 },
  { label: 'Generating quiz…', pct: 92 },
  { label: 'Building knowledge map…', pct: 98 },
]

// ── Upload Zone ───────────────────────────────────────────────────
function UploadZone() {
  const { uploadMaterial, isProcessing, processingStep, material, resetMaterial, hasRealData } = useApp()
  const [textInput, setTextInput] = useState('')
  const [mode, setMode] = useState('file') // 'file' | 'text'

  const onDrop = useCallback(async (accepted) => {
    if (!accepted.length) return
    const file = accepted[0]
    if (file.size > 10 * 1024 * 1024) { toast.error('File too large (max 10MB)'); return }
    await uploadMaterial(file, null)
  }, [uploadMaterial])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'] },
    maxFiles: 1,
    disabled: isProcessing,
  })

  const handleTextSubmit = async () => {
    if (textInput.trim().length < 50) { toast.error('Please enter at least 50 characters'); return }
    await uploadMaterial(null, textInput.trim())
    setTextInput('')
  }

  const currentStep = PROCESSING_STEPS.find(s => s.label === processingStep) || PROCESSING_STEPS[0]

  // Processing overlay — animated steps
  if (isProcessing) {
    return (
      <div className="card flex flex-col items-center justify-center py-12 text-center gap-5">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-accent-cyan/15 animate-spin-slow" />
          <div className="absolute inset-2 rounded-full border-2 border-t-accent-cyan border-transparent animate-spin" />
          <Brain className="absolute inset-0 m-auto w-6 h-6 text-accent-cyan" />
        </div>
        <div>
          <h3 className="font-display font-semibold text-text-primary mb-1">Processing Material</h3>
          <motion.p
            key={processingStep}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-text-secondary text-sm font-mono"
          >
            {processingStep || 'Analyzing…'}
          </motion.p>
        </div>
        <div className="w-56 space-y-2">
          <div className="flex justify-between text-xs font-mono text-text-muted">
            <span>Progress</span>
            <span>{currentStep.pct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-border overflow-hidden">
            <motion.div
              className="h-full progress-bar"
              initial={{ width: '5%' }}
              animate={{ width: `${currentStep.pct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            />
          </div>
        </div>
        <div className="space-y-1.5 w-full">
          {PROCESSING_STEPS.slice(0, 4).map((step) => {
            const done = PROCESSING_STEPS.indexOf(step) < PROCESSING_STEPS.indexOf(currentStep)
            const active = step.label === processingStep
            return (
              <div key={step.label} className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg transition-colors ${active ? 'bg-accent-cyan/8 text-accent-cyan' : done ? 'text-text-muted' : 'text-transparent'}`}>
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${active ? 'bg-accent-cyan animate-pulse' : done ? 'bg-emerald-500' : 'bg-transparent'}`} />
                {step.label}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // Success state
  if (material) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`card ${hasRealData ? 'border-emerald-500/20' : 'border-amber-500/20'}`}
      >
        <div className="flex items-center gap-3 mb-5">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${hasRealData ? 'bg-emerald-500/10 border border-emerald-500/20' : 'bg-amber-500/10 border border-amber-500/20'}`}>
            <CheckCircle className={`w-5 h-5 ${hasRealData ? 'text-emerald-400' : 'text-amber-400'}`} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-text-primary text-sm">
              {hasRealData ? 'AI Analysis Complete' : 'Demo Mode Active'}
            </h3>
            <p className="text-text-secondary text-xs truncate">{material.name}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Link to="/concepts" className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-accent-cyan/10 border border-accent-cyan/20 text-accent-cyan text-xs font-display font-semibold hover:bg-accent-cyan/15 transition-colors">
            <Network className="w-3.5 h-3.5" /> Knowledge Map
          </Link>
          <Link to="/quiz" className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 text-xs font-display font-semibold hover:bg-violet-500/15 transition-colors">
            <HelpCircle className="w-3.5 h-3.5" /> Take Quiz
          </Link>
        </div>
        <button
          className="w-full text-text-muted text-xs font-mono hover:text-accent-cyan transition-colors py-1.5 border border-transparent hover:border-border rounded-lg"
          onClick={resetMaterial}
        >
          ↑ Upload different material
        </button>
      </motion.div>
    )
  }

  return (
    <div className="card">
      {/* Mode toggle */}
      <div className="flex gap-1 p-1 rounded-xl bg-surface border border-border mb-5 w-fit">
        {['file', 'text'].map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-1.5 rounded-lg text-sm font-display font-medium transition-all duration-200 ${
              mode === m ? 'bg-accent-cyan/10 text-accent-cyan border border-accent-cyan/20' : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            {m === 'file' ? 'Upload File' : 'Paste Text'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'file' ? (
          <motion.div
            key="file"
            initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.2 }}
          >
            <div
              {...getRootProps()}
              className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300 ${
                isDragActive
                  ? 'border-accent-cyan bg-accent-cyan/5'
                  : 'border-border hover:border-accent-cyan/40 hover:bg-accent-cyan/3'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className={`w-10 h-10 mx-auto mb-4 transition-colors ${isDragActive ? 'text-accent-cyan' : 'text-text-muted'}`} />
              <p className="font-display font-medium text-text-primary mb-1">
                {isDragActive ? 'Drop it here!' : 'Drop your PDF or TXT'}
              </p>
              <p className="text-text-muted text-sm">or click to browse · max 10MB</p>
              <div className="flex items-center justify-center gap-4 mt-5">
                {['PDF', 'TXT'].map((ext) => (
                  <span key={ext} className="badge badge-cyan">{ext}</span>
                ))}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="text"
            initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.2 }}
          >
            <textarea
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Paste your lecture notes, research paper, or any text here (min. 50 characters)…"
              className="input-field resize-none h-40 mb-4"
            />
            <button onClick={handleTextSubmit} disabled={isProcessing} className="btn-primary w-full flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4" />
              Analyze Text
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Concept quick-list ────────────────────────────────────────────
function ConceptList() {
  const { concepts, explainConcept, selectedConcept } = useApp()

  const CLUSTER_COLORS = ['#00e5ff', '#7c3aed', '#00ffa3', '#ffb300', '#ff6b6b', '#a78bfa']

  // Pass live concepts snapshot to avoid stale closure in explainConcept
  const handleExplain = (concept) => explainConcept(concept, concepts)

  const top = [...concepts].sort((a, b) => b.importance - a.importance).slice(0, 8)

  return (
    <div className="card h-full">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-display font-semibold text-text-primary">Top Concepts</h3>
        <Link to="/concepts" className="text-accent-cyan text-xs font-mono hover:underline flex items-center gap-1">
          View All <ChevronRight className="w-3 h-3" />
        </Link>
      </div>
      <div className="space-y-2">
        {top.map((concept) => (
          <button
            key={concept.id}
            onClick={() => handleExplain(concept)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-200 ${
              selectedConcept?.id === concept.id
                ? 'bg-accent-cyan/10 border border-accent-cyan/20'
                : 'hover:bg-surface border border-transparent'
            }`}
          >
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ background: CLUSTER_COLORS[concept.cluster % CLUSTER_COLORS.length] }}
            />
            <span className="text-text-primary text-sm font-body flex-1 truncate">{concept.name}</span>
            <div className="flex items-center gap-1">
              <div className="h-1 rounded-full bg-border w-16 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${concept.importance * 100}%`,
                    background: CLUSTER_COLORS[concept.cluster % CLUSTER_COLORS.length],
                  }}
                />
              </div>
              <span className="text-text-muted text-xs font-mono w-8 text-right">
                {Math.round(concept.importance * 100)}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Explanation panel ─────────────────────────────────────────────
function ExplanationPanel() {
  const { selectedConcept, conceptExplanation, isLoadingExplanation, setSelectedConcept } = useApp()

  if (!selectedConcept) {
    return (
      <div className="card flex flex-col items-center justify-center py-12 text-center">
        <Brain className="w-10 h-10 text-text-muted mb-4" />
        <p className="text-text-secondary text-sm">Click any concept to get an AI explanation</p>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-accent-cyan" />
          <h3 className="font-display font-semibold text-text-primary truncate">{selectedConcept.name}</h3>
        </div>
        <button onClick={() => setSelectedConcept(null)} className="p-1 rounded-lg text-text-muted hover:text-text-secondary transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {isLoadingExplanation ? (
        <div className="space-y-3">
          {[100, 80, 90].map((w, i) => (
            <div key={i} className={`h-3 rounded-full shimmer`} style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : conceptExplanation ? (
        <div className="space-y-4">
          <div>
            <p className="text-text-secondary text-sm leading-relaxed">{conceptExplanation.summary}</p>
          </div>
          {conceptExplanation.details && (
            <div>
              <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2">Details</p>
              <p className="text-text-secondary text-sm leading-relaxed">{conceptExplanation.details}</p>
            </div>
          )}
          {conceptExplanation.examples?.length > 0 && (
            <div>
              <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2">Examples</p>
              <div className="space-y-2">
                {conceptExplanation.examples.map((ex, i) => (
                  <div key={i} className="flex gap-2 text-sm">
                    <span className="text-accent-cyan font-mono mt-0.5">→</span>
                    <p className="text-text-secondary leading-relaxed">{ex}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {conceptExplanation.related?.length > 0 && (
            <div>
              <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-2">Related</p>
              <div className="flex flex-wrap gap-2">
                {conceptExplanation.related.map((r) => (
                  <span key={r} className="badge badge-cyan text-xs">{r}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

// ── Quick nav cards ───────────────────────────────────────────────
const NAV_CARDS = [
  { to: '/concepts', icon: Network, label: 'Knowledge Map', desc: 'Interactive concept graph', color: '#00e5ff' },
  { to: '/quiz', icon: HelpCircle, label: 'Quiz Generator', desc: 'Test your understanding', color: '#7c3aed' },
  { to: '/insights', icon: BarChart3, label: 'Learning Insights', desc: 'Analytics & patterns', color: '#00ffa3' },
]

export default function DashboardPage() {
  const { concepts, material, hasRealData, backendOnline } = useApp()

  return (
    <div className="min-h-screen bg-void px-6 py-8">
      {/* Ambient glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 left-1/3 w-80 h-80 bg-accent-cyan/3 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-64 h-64 bg-violet-600/4 rounded-full blur-3xl" />
      </div>

      <div className="max-w-7xl mx-auto relative">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex items-center gap-2 mb-2">
            <span className="badge badge-emerald">
              <Zap className="w-3 h-3" /> Dashboard
            </span>
            {material && (
              <span className={`badge ${hasRealData ? 'badge-emerald' : 'badge-cyan'}`}>
                <FileText className="w-3 h-3" /> {material.name}
              </span>
            )}
            {/* Backend status pill */}
            {backendOnline === true && (
              <span className="badge badge-emerald"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> Backend online</span>
            )}
            {backendOnline === false && (
              <span className="badge" style={{ background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.25)', color: '#ff6b6b' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" /> Backend offline
              </span>
            )}
          </div>
          <h1 className="font-display font-extrabold text-3xl text-text-primary">
            Learning Dashboard
          </h1>
          <p className="text-text-secondary mt-1 text-sm">
            {hasRealData ? '✦ Real data from your upload — ' : '⚠ Demo data — '}
            {concepts.length} concepts · {[...new Set(concepts.map(c => c.cluster))].length} clusters
          </p>
        </motion.div>

        {/* Status banners */}
        <AnimatePresence>
          {/* No upload yet */}
          {!material && (
            <motion.div key="no-upload"
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-500/8 border border-amber-500/20 mb-5"
            >
              <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-amber-300/80 text-sm">
                Showing demo data. Upload your own material below to see AI-extracted concepts and a real quiz.
              </p>
            </motion.div>
          )}

          {/* Uploaded but backend was offline */}
          {material && !hasRealData && backendOnline === false && (
            <motion.div key="backend-offline"
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-start gap-3 px-4 py-3 rounded-xl bg-red-500/8 border border-red-500/20 mb-5"
            >
              <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-red-300/90 text-sm font-semibold mb-0.5">Backend is not running</p>
                <p className="text-red-300/60 text-xs font-mono">
                  cd backend &amp;&amp; source venv/bin/activate &amp;&amp; uvicorn main:app --reload --port 8000
                </p>
              </div>
            </motion.div>
          )}

          {/* Uploaded successfully with real data */}
          {material && hasRealData && (
            <motion.div key="success"
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex items-start gap-3 px-4 py-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20 mb-5"
            >
              <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-emerald-300/80 text-sm">
                <strong>Real AI analysis complete.</strong> Your quiz, knowledge map, and explanations are all based on <em>{material.name}</em>.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          {NAV_CARDS.map(({ to, icon: Icon, label, desc, color }, i) => (
            <motion.div
              key={to}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Link to={to} className="card card-hover flex items-center gap-4 group">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all duration-300 group-hover:scale-110"
                  style={{ background: `${color}15`, border: `1px solid ${color}25` }}
                >
                  <Icon className="w-5 h-5" style={{ color }} />
                </div>
                <div className="min-w-0">
                  <p className="font-display font-semibold text-text-primary text-sm">{label}</p>
                  <p className="text-text-muted text-xs truncate">{desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Upload + explanation — left */}
          <div className="lg:col-span-2 space-y-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
              <h2 className="font-display font-semibold text-text-secondary text-xs uppercase tracking-wider mb-3 font-mono">
                Upload Material
              </h2>
              <UploadZone />
            </motion.div>
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
              <h2 className="font-display font-semibold text-text-secondary text-xs uppercase tracking-wider mb-3 font-mono">
                AI Explanation
              </h2>
              <ExplanationPanel />
            </motion.div>
          </div>

          {/* Concept list — right */}
          <motion.div
            className="lg:col-span-3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="font-display font-semibold text-text-secondary text-xs uppercase tracking-wider mb-3 font-mono">
              Extracted Concepts
            </h2>
            <ConceptList />
          </motion.div>
        </div>
      </div>
    </div>
  )
}
