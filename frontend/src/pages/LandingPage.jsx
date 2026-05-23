import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform } from 'framer-motion'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  Brain, Network, Sparkles, Zap, ArrowRight, Upload,
  Map, HelpCircle, BarChart3, ChevronRight, Star,
  Shield, Cpu
} from 'lucide-react'

gsap.registerPlugin(ScrollTrigger)

// ── Feature cards data ────────────────────────────────────────────
const FEATURES = [
  {
    icon: Upload,
    title: 'Smart Upload',
    description: 'Drop any PDF or paste text. Our NLP pipeline extracts structured knowledge in seconds.',
    color: '#00e5ff',
    gradient: 'from-cyan-500/10 to-transparent',
  },
  {
    icon: Brain,
    title: 'AI Concept Extractor',
    description: 'sentence-transformers + FAISS identify core concepts and semantic relationships automatically.',
    color: '#7c3aed',
    gradient: 'from-violet-500/10 to-transparent',
  },
  {
    icon: Network,
    title: 'Knowledge Map',
    description: 'scikit-learn clustering groups related ideas into an interactive force-directed graph.',
    color: '#00ffa3',
    gradient: 'from-emerald-500/10 to-transparent',
  },
  {
    icon: HelpCircle,
    title: 'Smart Quiz',
    description: 'ML-generated questions adapt to your learning gaps and reinforce weak concept areas.',
    color: '#ffb300',
    gradient: 'from-amber-500/10 to-transparent',
  },
  {
    icon: BarChart3,
    title: 'Learning Insights',
    description: 'Frequency analysis, topic clustering, and importance scoring surface what matters most.',
    color: '#ff6b6b',
    gradient: 'from-red-500/10 to-transparent',
  },
  {
    icon: Sparkles,
    title: 'AI Explanations',
    description: 'Click any concept node for instant context-aware explanations with real examples.',
    color: '#a78bfa',
    gradient: 'from-purple-400/10 to-transparent',
  },
]

const STATS = [
  { value: '10x', label: 'Faster comprehension' },
  { value: '94%', label: 'Concept recall rate' },
  { value: '< 3s', label: 'Processing time' },
  { value: '∞', label: 'Topics supported' },
]

// ── Animated background graph nodes (decorative) ──────────────────
function HeroGraph() {
  const nodes = [
    { x: '20%', y: '30%', size: 12, delay: 0, color: '#00e5ff' },
    { x: '75%', y: '25%', size: 8, delay: 0.3, color: '#7c3aed' },
    { x: '60%', y: '60%', size: 14, delay: 0.6, color: '#00ffa3' },
    { x: '30%', y: '65%', size: 10, delay: 0.9, color: '#00e5ff' },
    { x: '85%', y: '55%', size: 9, delay: 1.2, color: '#7c3aed' },
    { x: '50%', y: '40%', size: 16, delay: 0.15, color: '#00ffa3' },
    { x: '10%', y: '55%', size: 7, delay: 0.5, color: '#ffb300' },
    { x: '90%', y: '35%', size: 11, delay: 0.8, color: '#00e5ff' },
  ]

  const edges = [
    [0, 5], [1, 5], [2, 5], [3, 5], [4, 2], [6, 3], [7, 1],
  ]

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <svg className="absolute inset-0 w-full h-full opacity-30">
        <defs>
          <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.6" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
        </defs>
        {edges.map(([a, b], i) => (
          <motion.line
            key={i}
            x1={nodes[a].x} y1={nodes[a].y}
            x2={nodes[b].x} y2={nodes[b].y}
            stroke="rgba(0,229,255,0.2)"
            strokeWidth="1"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.5, delay: nodes[a].delay + 0.5, ease: 'easeOut' }}
          />
        ))}
        {nodes.map((node, i) => (
          <motion.g key={i}>
            <motion.circle
              cx={node.x} cy={node.y} r={node.size * 3}
              fill={node.color} opacity={0.05}
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ duration: 0.8, delay: node.delay }}
            />
            <motion.circle
              cx={node.x} cy={node.y} r={node.size}
              fill="none" stroke={node.color} strokeWidth="1.5"
              opacity={0.6}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: [0, 0.8, 0.6] }}
              transition={{ duration: 0.6, delay: node.delay + 0.2 }}
            />
            <motion.circle
              cx={node.x} cy={node.y} r={node.size / 2}
              fill={node.color} opacity={0.7}
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.2, 1] }}
              transition={{ duration: 0.5, delay: node.delay + 0.3 }}
            />
          </motion.g>
        ))}
      </svg>

      {/* Scan line effect */}
      <div className="absolute inset-0 overflow-hidden opacity-20">
        <div className="absolute w-full h-px bg-gradient-to-r from-transparent via-accent-cyan to-transparent animate-scan" />
      </div>
    </div>
  )
}

export default function LandingPage() {
  const heroRef = useRef(null)
  const featuresRef = useRef(null)
  const { scrollYProgress } = useScroll()
  const heroY = useTransform(scrollYProgress, [0, 0.5], [0, -80])
  const heroOpacity = useTransform(scrollYProgress, [0, 0.35], [1, 0])

  // GSAP scroll animations for feature cards
  useEffect(() => {
    const cards = featuresRef.current?.querySelectorAll('.feature-card')
    if (!cards?.length) return

    cards.forEach((card, i) => {
      gsap.fromTo(card,
        { opacity: 0, y: 50 },
        {
          opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            toggleActions: 'play none none reverse',
          },
          delay: (i % 3) * 0.1,
        }
      )
    })

    // GSAP stats counter animation
    const statsEl = document.querySelectorAll('.stat-item')
    statsEl.forEach((el) => {
      gsap.fromTo(el,
        { opacity: 0, scale: 0.8 },
        {
          opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.7)',
          scrollTrigger: { trigger: el, start: 'top 90%' },
        }
      )
    })

    return () => ScrollTrigger.getAll().forEach((t) => t.kill())
  }, [])

  return (
    <div className="min-h-screen bg-void overflow-hidden">
      {/* ── Ambient background ────────────────────────────────── */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-accent-cyan/5 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-violet-600/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-emerald-500/4 rounded-full blur-3xl" />
        <div className="absolute inset-0 bg-grid-pattern opacity-30" />
      </div>

      {/* ── Minimal landing navbar ────────────────────────────── */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-50 flex items-center justify-between px-8 py-5 max-w-7xl mx-auto"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-surface border border-accent-cyan/30 flex items-center justify-center">
            <Brain className="w-4 h-4 text-accent-cyan" />
          </div>
          <span className="font-display font-bold text-xl">
            Insight<span className="text-accent-cyan">Forge</span>
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-8">
          {['Features', 'How it works', 'Docs'].map((item) => (
            <a key={item} href="#features" className="text-text-secondary hover:text-text-primary text-sm font-display transition-colors">
              {item}
            </a>
          ))}
        </nav>
        <Link
          to="/dashboard"
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent-cyan text-void text-sm font-display font-bold hover:shadow-lg transition-all duration-300"
          style={{ boxShadow: '0 0 20px rgba(0,229,255,0.25)' }}
        >
          Get Started <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.header>

      {/* ── HERO SECTION ─────────────────────────────────────── */}
      <motion.section
        ref={heroRef}
        style={{ y: heroY, opacity: heroOpacity }}
        className="relative min-h-[90vh] flex flex-col items-center justify-center text-center px-6 pt-8"
      >
        <HeroGraph />

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="badge badge-cyan mb-8"
        >
          <Sparkles className="w-3 h-3" />
          AI-Powered Learning Intelligence Platform
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
          className="font-display font-extrabold text-6xl md:text-8xl leading-none tracking-tight max-w-5xl"
        >
          <span className="text-text-primary">Transform</span>
          <br />
          <span className="gradient-text-cyan">Knowledge</span>
          <br />
          <span className="text-text-primary">Into Maps</span>
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-8 text-lg md:text-xl text-text-secondary max-w-2xl leading-relaxed font-body"
        >
          Upload your learning material and watch AI extract concepts, build interactive
          knowledge maps, and generate adaptive quizzes — all in under 3 seconds.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.7 }}
          className="flex flex-col sm:flex-row items-center gap-4 mt-10"
        >
          <Link to="/dashboard" className="btn-primary flex items-center gap-2 text-sm font-display">
            <Zap className="w-4 h-4" />
            Start For Free
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/concepts" className="btn-ghost flex items-center gap-2 text-sm font-display">
            <Network className="w-4 h-4" />
            View Demo Map
          </Link>
        </motion.div>

        {/* Trust badges */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="flex items-center gap-6 mt-10 text-text-muted text-xs font-mono"
        >
          {['No signup required', 'Open source ML', '100% private'].map((item, i) => (
            <span key={i} className="flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-emerald-400" /> {item}
            </span>
          ))}
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <span className="text-text-muted text-xs font-mono">scroll to explore</span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-5 h-8 rounded-full border border-border flex items-start justify-center pt-1.5"
          >
            <div className="w-1 h-2 rounded-full bg-accent-cyan/50" />
          </motion.div>
        </motion.div>
      </motion.section>

      {/* ── STATS SECTION ─────────────────────────────────────── */}
      <section className="relative py-20 px-6">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          {STATS.map((stat, i) => (
            <div key={i} className="stat-item card text-center opacity-0">
              <div className="font-display font-extrabold text-4xl gradient-text-cyan mb-2">
                {stat.value}
              </div>
              <div className="text-text-secondary text-sm font-body">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── FEATURES SECTION ─────────────────────────────────── */}
      <section id="features" ref={featuresRef} className="relative py-20 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Section header */}
          <div className="text-center mb-16">
            <div className="badge badge-violet mx-auto mb-4">
              <Cpu className="w-3 h-3" /> Powered by ML
            </div>
            <h2 className="font-display font-bold text-4xl md:text-5xl text-text-primary mb-4">
              Intelligence at every step
            </h2>
            <p className="text-text-secondary text-lg max-w-xl mx-auto">
              Six integrated AI modules work together to transform raw text into structured learning experiences.
            </p>
          </div>

          {/* Feature grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat, i) => {
              const Icon = feat.icon
              return (
                <div
                  key={i}
                  className="feature-card card card-hover opacity-0 group relative overflow-hidden"
                >
                  {/* Hover gradient background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${feat.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500`} />

                  <div className="relative">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center mb-5"
                      style={{ background: `${feat.color}15`, border: `1px solid ${feat.color}25` }}
                    >
                      <Icon className="w-5 h-5" style={{ color: feat.color }} />
                    </div>
                    <h3 className="font-display font-semibold text-lg text-text-primary mb-3">
                      {feat.title}
                    </h3>
                    <p className="text-text-secondary text-sm leading-relaxed font-body">
                      {feat.description}
                    </p>
                    <div
                      className="flex items-center gap-1.5 mt-5 text-xs font-mono opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ color: feat.color }}
                    >
                      Explore <ChevronRight className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section className="relative py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display font-bold text-4xl text-text-primary mb-4">
              From upload to insight in 3 steps
            </h2>
          </div>
          <div className="space-y-4">
            {[
              { n: '01', title: 'Upload Your Material', desc: 'Drag & drop a PDF or paste any text. Supports lecture notes, research papers, textbooks.' },
              { n: '02', title: 'AI Extracts & Clusters', desc: 'NLP pipeline identifies key concepts, computes semantic embeddings, and groups related ideas.' },
              { n: '03', title: 'Learn Interactively', desc: 'Explore your knowledge map, click concepts for AI explanations, and take adaptive quizzes.' },
            ].map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="card card-hover flex items-start gap-6"
              >
                <div className="font-mono font-bold text-3xl text-accent-cyan/30 min-w-[48px]">
                  {step.n}
                </div>
                <div>
                  <h3 className="font-display font-semibold text-text-primary mb-2">{step.title}</h3>
                  <p className="text-text-secondary text-sm leading-relaxed">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA SECTION ──────────────────────────────────────── */}
      <section className="relative py-24 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="relative card overflow-hidden"
            style={{ background: 'linear-gradient(135deg, rgba(0,229,255,0.06) 0%, rgba(124,58,237,0.06) 100%)', borderColor: 'rgba(0,229,255,0.15)' }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-px bg-gradient-to-r from-transparent via-accent-cyan to-transparent" />
            <Star className="w-8 h-8 text-accent-cyan mx-auto mb-6" />
            <h2 className="font-display font-extrabold text-4xl text-text-primary mb-4">
              Ready to forge your knowledge?
            </h2>
            <p className="text-text-secondary mb-8 leading-relaxed">
              Join students transforming how they learn. Upload your first material and see your knowledge map come alive.
            </p>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-accent-cyan text-void font-display font-bold text-lg hover:shadow-2xl transition-all duration-300"
              style={{ boxShadow: '0 0 40px rgba(0,229,255,0.3)' }}
            >
              <Zap className="w-5 h-5" />
              Launch InsightForge
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────── */}
      <footer className="border-t border-border py-8 px-6 text-center">
        <div className="flex items-center justify-center gap-3 mb-3">
          <Brain className="w-4 h-4 text-accent-cyan" />
          <span className="font-display font-bold text-text-primary">
            Insight<span className="text-accent-cyan">Forge</span> AI
          </span>
        </div>
        <p className="text-text-muted text-xs font-mono">
          Built with React · FastAPI · scikit-learn · sentence-transformers · FAISS
        </p>
      </footer>
    </div>
  )
}
