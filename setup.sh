#!/usr/bin/env bash
# setup.sh — One-command setup for InsightForge AI
# Usage: bash setup.sh

set -e

echo ""
echo "╔══════════════════════════════════════╗"
echo "║    InsightForge AI — Setup Script    ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── Frontend ──────────────────────────────────────────────────────
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..
echo "✅ Frontend ready."
echo ""

# ── Backend ───────────────────────────────────────────────────────
echo "🐍 Setting up Python virtual environment..."
cd backend

python3 -m venv venv
source venv/bin/activate

echo "📦 Installing Python packages (this may take a few minutes)..."
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo "📥 Downloading spaCy English model..."
python -m spacy download en_core_web_sm -q

echo "📥 Downloading NLTK corpora..."
python -c "
import nltk
for corpus in ['stopwords', 'punkt', 'punkt_tab']:
    nltk.download(corpus, quiet=True)
print('NLTK corpora downloaded.')
"

cd ..
echo "✅ Backend ready."
echo ""
echo "══════════════════════════════════════════"
echo "🚀 Setup complete! To run InsightForge AI:"
echo ""
echo "  Terminal 1 (backend):"
echo "    cd backend && source venv/bin/activate"
echo "    uvicorn main:app --reload --port 8000"
echo ""
echo "  Terminal 2 (frontend):"
echo "    cd frontend && npm run dev"
echo ""
echo "  Then open: http://localhost:5173"
echo "══════════════════════════════════════════"
