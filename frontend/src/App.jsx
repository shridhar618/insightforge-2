import React from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { Toaster } from 'react-hot-toast'

// Pages
import LandingPage from './pages/LandingPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import ConceptsPage from './pages/ConceptsPage.jsx'
import QuizPage from './pages/QuizPage.jsx'
import InsightsPage from './pages/InsightsPage.jsx'

// Layout
import Navbar from './components/Navbar.jsx'
import PageTransition from './components/PageTransition.jsx'

// Context
import { AppProvider } from './hooks/useAppContext.jsx'

export default function App() {
  const location = useLocation()
  const isLanding = location.pathname === '/'

  return (
    <AppProvider>
      {/* Global toast notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#0d1520',
            color: '#e8edf5',
            border: '1px solid #1a2535',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#00ffa3', secondary: '#0d1520' } },
          error: { iconTheme: { primary: '#ff4757', secondary: '#0d1520' } },
        }}
      />

      {/* Navbar shown on all pages except landing */}
      {!isLanding && <Navbar />}

      {/* Animated page transitions */}
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={
            <PageTransition>
              <LandingPage />
            </PageTransition>
          } />
          <Route path="/dashboard" element={
            <PageTransition>
              <DashboardPage />
            </PageTransition>
          } />
          <Route path="/concepts" element={
            <PageTransition>
              <ConceptsPage />
            </PageTransition>
          } />
          <Route path="/quiz" element={
            <PageTransition>
              <QuizPage />
            </PageTransition>
          } />
          <Route path="/insights" element={
            <PageTransition>
              <InsightsPage />
            </PageTransition>
          } />
        </Routes>
      </AnimatePresence>
    </AppProvider>
  )
}
