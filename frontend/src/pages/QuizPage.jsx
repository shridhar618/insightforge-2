import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  HelpCircle, CheckCircle, XCircle, ChevronRight,
  RotateCcw, Trophy, Brain, AlertCircle, Zap
} from 'lucide-react'
import { useApp } from '../hooks/useAppContext.jsx'

const DIFFICULTY_COLORS = { easy: '#00ffa3', medium: '#ffb300', hard: '#ff6b6b' }

export default function QuizPage() {
  const { quiz, hasRealData, material } = useApp()

  // Local quiz state — reset whenever quiz data changes (new upload)
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answers, setAnswers] = useState([])
  const [finished, setFinished] = useState(false)
  const [showResult, setShowResult] = useState(false)

  // KEY FIX: reset quiz UI whenever the quiz questions array changes
  useEffect(() => {
    setCurrent(0)
    setSelected(null)
    setAnswers([])
    setFinished(false)
    setShowResult(false)
  }, [quiz])

  if (!quiz.length) {
    return (
      <div className="min-h-screen bg-void flex items-center justify-center px-6">
        <div className="text-center card max-w-sm">
          <Brain className="w-10 h-10 text-text-muted mx-auto mb-4" />
          <h2 className="font-display font-semibold text-text-primary mb-2">No Quiz Yet</h2>
          <p className="text-text-secondary text-sm mb-5">Upload your learning material on the Dashboard to generate a personalized quiz.</p>
          <Link to="/dashboard" className="btn-primary flex items-center justify-center gap-2 text-sm">
            <Zap className="w-4 h-4" /> Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  const q = quiz[current]
  const score = answers.filter((a) => a.correct).length

  const handleSelect = (idx) => {
    if (selected !== null) return
    setSelected(idx)
    setShowResult(true)
    setAnswers((prev) => [...prev, { qId: q.id, selected: idx, correct: idx === q.correct }])
  }

  const handleNext = () => {
    setSelected(null)
    setShowResult(false)
    if (current + 1 >= quiz.length) {
      setFinished(true)
    } else {
      setCurrent((c) => c + 1)
    }
  }

  const handleRestart = () => {
    setCurrent(0)
    setSelected(null)
    setAnswers([])
    setFinished(false)
    setShowResult(false)
  }

  const pct = Math.round((score / quiz.length) * 100)

  return (
    <div className="min-h-screen bg-void px-6 py-8">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/4 right-1/3 w-72 h-72 bg-violet-600/4 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-64 h-64 bg-accent-cyan/3 rounded-full blur-3xl" />
      </div>

      <div className="max-w-2xl mx-auto relative">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-7">
          <div className="flex items-center gap-2 mb-2">
            <HelpCircle className="w-4 h-4 text-violet-400" />
            <span className="text-violet-400 text-sm font-mono">Smart Quiz</span>
            {hasRealData && material && (
              <span className="badge badge-emerald text-xs ml-1">From: {material.name}</span>
            )}
            {!hasRealData && (
              <span className="badge text-xs ml-1" style={{ background: 'rgba(255,179,0,0.08)', border: '1px solid rgba(255,179,0,0.2)', color: '#ffb300' }}>
                Demo quiz
              </span>
            )}
          </div>
          <h1 className="font-display font-extrabold text-3xl text-text-primary">
            Test Your Knowledge
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            {quiz.length} questions · {[...new Set(quiz.map(q => q.difficulty))].join(', ')} difficulty
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {finished ? (
            /* ── Results screen ──────────────────────────────── */
            <motion.div
              key="results"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="card"
            >
              {/* Score circle */}
              <div className="flex flex-col items-center py-8">
                <div className="relative w-28 h-28 mb-5">
                  <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="#1a2535" strokeWidth="8" />
                    <motion.circle
                      cx="50" cy="50" r="42" fill="none"
                      stroke={pct >= 70 ? '#00ffa3' : pct >= 40 ? '#ffb300' : '#ff6b6b'}
                      strokeWidth="8" strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 42}`}
                      initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                      animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - pct / 100) }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display font-bold text-2xl text-text-primary">{pct}%</span>
                    <span className="text-text-muted text-xs font-mono">{score}/{quiz.length}</span>
                  </div>
                </div>

                <h2 className="font-display font-bold text-2xl text-text-primary mb-1">
                  {pct === 100 ? '🎯 Perfect Score!' : pct >= 70 ? '🌟 Great Job!' : pct >= 40 ? '📚 Keep Going!' : '💡 Keep Practicing!'}
                </h2>
                <p className="text-text-secondary text-sm">
                  {pct >= 70 ? "You've got a strong grasp of this material." : "Review the concepts below and try again."}
                </p>
              </div>

              {/* Question-by-question breakdown */}
              <div className="border-t border-border pt-5 space-y-2 mb-6">
                <p className="text-text-muted text-xs font-mono uppercase tracking-wider mb-3">Question Breakdown</p>
                {answers.map((a, i) => {
                  const qRef = quiz.find((q) => q.id === a.qId)
                  if (!qRef) return null
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className="flex items-start gap-3 px-4 py-3 rounded-xl bg-surface"
                    >
                      {a.correct
                        ? <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                        : <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                      }
                      <div className="min-w-0 flex-1">
                        <p className="text-text-primary text-sm font-display font-medium truncate">{qRef.concept}</p>
                        {!a.correct && (
                          <p className="text-text-muted text-xs mt-0.5">
                            Correct: <span className="text-emerald-400">{qRef.options[qRef.correct]}</span>
                          </p>
                        )}
                      </div>
                      <span
                        className="badge text-xs flex-shrink-0"
                        style={{
                          background: `${DIFFICULTY_COLORS[qRef.difficulty]}10`,
                          border: `1px solid ${DIFFICULTY_COLORS[qRef.difficulty]}25`,
                          color: DIFFICULTY_COLORS[qRef.difficulty],
                        }}
                      >
                        {qRef.difficulty}
                      </span>
                    </motion.div>
                  )
                })}
              </div>

              <div className="flex gap-3">
                <button onClick={handleRestart} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
                  <RotateCcw className="w-4 h-4" /> Retake Quiz
                </button>
                <Link to="/concepts" className="btn-ghost flex-1 flex items-center justify-center gap-2 text-sm">
                  View Map
                </Link>
              </div>
            </motion.div>
          ) : (
            /* ── Question screen ─────────────────────────────── */
            <motion.div
              key={`q-${current}`}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.28 }}
            >
              {/* Meta row */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-text-muted text-sm font-mono">
                  {current + 1} <span className="text-text-muted/40">/</span> {quiz.length}
                </span>
                <div className="flex items-center gap-2">
                  {q.difficulty && (
                    <span
                      className="badge text-xs"
                      style={{
                        background: `${DIFFICULTY_COLORS[q.difficulty]}10`,
                        border: `1px solid ${DIFFICULTY_COLORS[q.difficulty]}25`,
                        color: DIFFICULTY_COLORS[q.difficulty],
                      }}
                    >
                      {q.difficulty}
                    </span>
                  )}
                  {q.concept && (
                    <span className="badge badge-violet text-xs max-w-[140px] truncate">{q.concept}</span>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-1 rounded-full bg-border overflow-hidden mb-6">
                <motion.div
                  className="h-full progress-bar"
                  animate={{ width: `${(current / quiz.length) * 100}%` }}
                  transition={{ duration: 0.4 }}
                />
              </div>

              {/* Question */}
              <div className="card mb-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <HelpCircle className="w-4 h-4 text-violet-400" />
                  </div>
                  <h2 className="font-display font-semibold text-text-primary text-lg leading-snug">
                    {q.question}
                  </h2>
                </div>
              </div>

              {/* Answer options */}
              <div className="space-y-2.5 mb-6">
                {q.options.map((opt, i) => {
                  let variant = 'idle'
                  if (showResult) {
                    if (i === q.correct) variant = 'correct'
                    else if (i === selected) variant = 'wrong'
                    else variant = 'dim'
                  }

                  const variantClasses = {
                    idle: 'border-border hover:border-violet-400/40 hover:bg-violet-500/5 cursor-pointer',
                    correct: 'border-emerald-400/60 bg-emerald-500/10 cursor-default',
                    wrong: 'border-red-400/60 bg-red-500/10 cursor-default',
                    dim: 'border-border/50 opacity-50 cursor-default',
                  }

                  const letterColors = {
                    idle: 'bg-surface text-text-muted',
                    correct: 'bg-emerald-500 text-void',
                    wrong: 'bg-red-500 text-white',
                    dim: 'bg-surface text-text-muted/40',
                  }

                  const textColors = {
                    idle: 'text-text-primary',
                    correct: 'text-emerald-400',
                    wrong: 'text-red-400',
                    dim: 'text-text-secondary/50',
                  }

                  return (
                    <motion.button
                      key={i}
                      onClick={() => handleSelect(i)}
                      disabled={selected !== null}
                      whileHover={selected === null ? { scale: 1.01 } : {}}
                      whileTap={selected === null ? { scale: 0.99 } : {}}
                      className={`w-full flex items-center gap-3 p-4 rounded-xl border text-left transition-all duration-200 ${variantClasses[variant]}`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-mono font-bold flex-shrink-0 transition-all duration-200 ${letterColors[variant]}`}>
                        {variant === 'correct' ? '✓' : variant === 'wrong' ? '✗' : String.fromCharCode(65 + i)}
                      </div>
                      <span className={`text-sm font-body leading-snug transition-colors ${textColors[variant]}`}>
                        {opt}
                      </span>
                    </motion.button>
                  )
                })}
              </div>

              {/* Feedback + Next button */}
              <AnimatePresence>
                {showResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between"
                  >
                    <div className={`flex items-center gap-2 text-sm font-display font-semibold ${
                      selected === q.correct ? 'text-emerald-400' : 'text-red-400'
                    }`}>
                      {selected === q.correct
                        ? <><CheckCircle className="w-4 h-4" /> Correct!</>
                        : <><XCircle className="w-4 h-4" /> Incorrect — see highlighted answer</>
                      }
                    </div>
                    <button
                      onClick={handleNext}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-cyan/10 border border-accent-cyan/25 text-accent-cyan text-sm font-display font-semibold hover:bg-accent-cyan/15 transition-colors"
                    >
                      {current + 1 >= quiz.length ? 'See Results' : 'Next'}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
