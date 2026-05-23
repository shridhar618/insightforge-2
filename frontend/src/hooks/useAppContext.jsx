/**
 * AppContext — global state for InsightForge AI
 * Holds: uploaded material, extracted concepts, knowledge map data,
 *        quiz questions, and processing status flags.
 */
import React, { createContext, useContext, useState, useCallback, useRef } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

const AppContext = createContext(null)

const API_BASE = '/api'

// ── Demo data used when backend is not running ──────────────────────
const DEMO_CONCEPTS = [
  { id: 1, name: 'Neural Networks', importance: 0.95, cluster: 0, frequency: 12 },
  { id: 2, name: 'Backpropagation', importance: 0.88, cluster: 0, frequency: 9 },
  { id: 3, name: 'Gradient Descent', importance: 0.85, cluster: 0, frequency: 11 },
  { id: 4, name: 'Activation Functions', importance: 0.78, cluster: 0, frequency: 7 },
  { id: 5, name: 'Convolutional Layers', importance: 0.82, cluster: 1, frequency: 8 },
  { id: 6, name: 'Pooling Layers', importance: 0.70, cluster: 1, frequency: 6 },
  { id: 7, name: 'Feature Extraction', importance: 0.75, cluster: 1, frequency: 7 },
  { id: 8, name: 'Transfer Learning', importance: 0.80, cluster: 1, frequency: 9 },
  { id: 9, name: 'Overfitting', importance: 0.72, cluster: 2, frequency: 8 },
  { id: 10, name: 'Regularization', importance: 0.68, cluster: 2, frequency: 6 },
  { id: 11, name: 'Dropout', importance: 0.65, cluster: 2, frequency: 5 },
  { id: 12, name: 'Batch Normalization', importance: 0.71, cluster: 2, frequency: 6 },
  { id: 13, name: 'Attention Mechanism', importance: 0.90, cluster: 3, frequency: 10 },
  { id: 14, name: 'Transformer', importance: 0.92, cluster: 3, frequency: 11 },
  { id: 15, name: 'Self-Attention', importance: 0.86, cluster: 3, frequency: 8 },
  { id: 16, name: 'Embeddings', importance: 0.83, cluster: 3, frequency: 9 },
]

const DEMO_RELATIONS = [
  { source: 1, target: 2, weight: 0.9 },
  { source: 1, target: 3, weight: 0.85 },
  { source: 1, target: 4, weight: 0.75 },
  { source: 2, target: 3, weight: 0.8 },
  { source: 5, target: 6, weight: 0.7 },
  { source: 5, target: 7, weight: 0.75 },
  { source: 7, target: 8, weight: 0.8 },
  { source: 9, target: 10, weight: 0.85 },
  { source: 10, target: 11, weight: 0.75 },
  { source: 10, target: 12, weight: 0.7 },
  { source: 13, target: 14, weight: 0.9 },
  { source: 13, target: 15, weight: 0.95 },
  { source: 14, target: 15, weight: 0.85 },
  { source: 14, target: 16, weight: 0.8 },
  { source: 1, target: 13, weight: 0.6 },
  { source: 8, target: 14, weight: 0.65 },
]

const DEMO_QUIZ = [
  {
    id: 1,
    question: 'What is backpropagation primarily used for in neural networks?',
    options: [
      'Initializing weights randomly',
      'Computing gradients to update model weights',
      'Normalizing input data',
      'Selecting activation functions',
    ],
    correct: 1,
    concept: 'Backpropagation',
    difficulty: 'medium',
  },
  {
    id: 2,
    question: 'Which mechanism allows Transformers to weigh the importance of different tokens?',
    options: ['Convolution', 'Dropout', 'Self-Attention', 'Batch Normalization'],
    correct: 2,
    concept: 'Attention Mechanism',
    difficulty: 'medium',
  },
  {
    id: 3,
    question: 'Transfer Learning primarily helps with:',
    options: [
      'Preventing overfitting via regularization',
      'Leveraging pre-trained model knowledge for new tasks',
      'Reducing the number of layers',
      'Speeding up batch processing',
    ],
    correct: 1,
    concept: 'Transfer Learning',
    difficulty: 'easy',
  },
  {
    id: 4,
    question: 'Dropout regularization works by:',
    options: [
      'Adding L2 penalty to the loss',
      'Randomly zeroing neuron outputs during training',
      'Clipping gradient values',
      'Increasing learning rate adaptively',
    ],
    correct: 1,
    concept: 'Dropout',
    difficulty: 'hard',
  },
]

export function AppProvider({ children }) {
  // ── State ──────────────────────────────────────────────────────────
  const [material, setMaterial] = useState(null)
  const [concepts, setConcepts] = useState(DEMO_CONCEPTS)
  const [relations, setRelations] = useState(DEMO_RELATIONS)
  const [quiz, setQuiz] = useState(DEMO_QUIZ)
  const [selectedConcept, setSelectedConcept] = useState(null)
  const [conceptExplanation, setConceptExplanation] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isLoadingExplanation, setIsLoadingExplanation] = useState(false)
  const [processingStep, setProcessingStep] = useState('')
  const [insights, setInsights] = useState(null)
  const [hasRealData, setHasRealData] = useState(false)
  const [backendOnline, setBackendOnline] = useState(null) // null=unknown, true, false

  // Keep a ref to current concepts so explainConcept never captures stale state
  const conceptsRef = useRef(DEMO_CONCEPTS)
  const updateConcepts = (c) => { conceptsRef.current = c; setConcepts(c) }

  // ── Reset back to upload screen ───────────────────────────────────
  const resetMaterial = useCallback(() => {
    setMaterial(null)
    updateConcepts(DEMO_CONCEPTS)
    setRelations(DEMO_RELATIONS)
    setQuiz(DEMO_QUIZ)
    setInsights(null)
    setHasRealData(false)
    setSelectedConcept(null)
    setConceptExplanation(null)
    setBackendOnline(null)
  }, [])

  // ── Upload & process material ─────────────────────────────────────
  const uploadMaterial = useCallback(async (file, text) => {
    setIsProcessing(true)
    setProcessingStep('Parsing document…')

    try {
      const formData = new FormData()
      if (file) formData.append('file', file)
      if (text) formData.append('text', text)

      setProcessingStep('Extracting concepts with NLP…')
      const response = await axios.post(`${API_BASE}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
      })

      const data = response.data
      setBackendOnline(true)

      // Update concepts via ref so explainConcept always sees fresh data
      updateConcepts(data.concepts)
      setRelations(data.relations)
      setInsights(data.insights)
      setMaterial({ name: file?.name || 'Pasted Text', size: file?.size })
      setHasRealData(true)
      setProcessingStep('Building knowledge map…')
      setSelectedConcept(null)
      setConceptExplanation(null)

      // Use quiz returned directly by the pipeline
      if (data.quiz && data.quiz.length > 0) {
        setQuiz(data.quiz)
      } else {
        // Fallback: ask backend to generate quiz from extracted concept names
        try {
          const quizResponse = await axios.post(`${API_BASE}/generate-quiz`, {
            concepts: data.concepts.slice(0, 12).map((c) => c.name),
            n_questions: 6,
          })
          if (quizResponse.data.questions?.length > 0) {
            setQuiz(quizResponse.data.questions)
          }
        } catch (quizErr) {
          console.warn('Quiz generation failed, keeping demo quiz:', quizErr.message)
        }
      }

      toast.success(`✓ Processed ${data.concepts?.length || 0} concepts from your material!`)
    } catch (err) {
      setBackendOnline(false)
      const isNetworkError = !err.response
      console.warn('Upload failed:', err.message, err.response?.data)
      setMaterial({ name: file?.name || 'Pasted Text (Demo)', size: null })

      if (isNetworkError) {
        toast('Backend not running — showing demo data', { icon: '⚠️' })
      } else {
        toast.error(`Error: ${err.response?.data?.detail || err.message}`)
      }
    } finally {
      setIsProcessing(false)
      setProcessingStep('')
    }
  }, [])

  // ── Fetch AI explanation for a clicked concept ────────────────────
  // Uses conceptsRef so it always reads the latest concepts without needing
  // to be recreated (and thus invalidating all D3/callback dependencies)
  const explainConcept = useCallback(async (concept, passedConcepts) => {
    setSelectedConcept(concept)
    setConceptExplanation(null)
    setIsLoadingExplanation(true)

    // Priority: explicitly passed > ref (set on every setConcepts call)
    const liveConcepts = passedConcepts || conceptsRef.current

    try {
      const response = await axios.post(`${API_BASE}/explain`, {
        concept: concept.name,
        context: liveConcepts.map((c) => c.name),
      }, { timeout: 15000 })
      setConceptExplanation(response.data)
    } catch (err) {
      console.warn('Explain API failed:', err.message)
      // Rich offline fallback using cluster peers
      const peers = liveConcepts
        .filter((c) => c.cluster === concept.cluster && c.id !== concept.id)
        .sort((a, b) => b.importance - a.importance)

      const importancePct = Math.round(concept.importance * 100)
      setConceptExplanation({
        concept: concept.name,
        summary: `"${concept.name}" is a key concept extracted from your material with an importance score of ${importancePct}/100. It appears ${concept.frequency} time(s) in the document.`,
        details: peers.length > 0
          ? `It belongs to a semantic cluster alongside ${peers.slice(0, 3).map(c => `"${c.name}"`).join(', ')}. These concepts are closely related and represent a coherent topic domain within your material. Understanding them together will accelerate your comprehension.`
          : 'This concept was identified as significant by the NLP pipeline based on its term frequency and semantic weight.',
        examples: [
          `Document frequency: ${concept.frequency} mention(s) — ${concept.frequency > 8 ? 'a heavily discussed topic' : concept.frequency > 4 ? 'a moderately discussed topic' : 'a supporting topic'}.`,
          `Importance rank: ${importancePct}/100 — ${importancePct >= 80 ? 'a core concept you should master first' : importancePct >= 60 ? 'a supporting concept worth understanding well' : 'a supplementary term to review'}.`,
        ],
        related: peers.slice(0, 4).map((c) => c.name),
      })
    } finally {
      setIsLoadingExplanation(false)
    }
  }, []) // no deps needed — uses ref

  return (
    <AppContext.Provider value={{
      material, concepts, relations, quiz, insights,
      selectedConcept, conceptExplanation, isProcessing,
      isLoadingExplanation, processingStep, hasRealData, backendOnline,
      uploadMaterial, explainConcept, setSelectedConcept, resetMaterial,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
