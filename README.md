# InsightForge AI 🧠

> Visual Learning Intelligence Platform — transform any document into an interactive knowledge map, AI-powered explanations, and adaptive quizzes.

![Stack](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61dafb?style=flat-square)
![Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)
![Stack](https://img.shields.io/badge/ML-scikit--learn%20%2B%20FAISS-orange?style=flat-square)
![Stack](https://img.shields.io/badge/Embeddings-sentence--transformers-blueviolet?style=flat-square)

---

## Features

| Feature | Technology |
|---|---|
| Document ingestion (PDF / TXT) | `pdfplumber` |
| Concept extraction | `spaCy` NER + `RAKE` keyphrases |
| Semantic embeddings | `sentence-transformers` (`all-MiniLM-L6-v2`) |
| Similarity search | `FAISS` flat inner-product index |
| Knowledge clustering | `scikit-learn` KMeans |
| Knowledge graph | `D3.js` force-directed simulation |
| Smart quiz | Template-based MC generation |
| Learning analytics | TF-IDF frequency + importance scoring |
| Animations | `Framer Motion` + `GSAP` ScrollTrigger |
| Routing | `React Router DOM` v6 |

---

## Project Structure

```
insightforge/
├── frontend/
│   ├── src/
│   │   ├── components/     # Navbar, PageTransition
│   │   ├── pages/          # Landing, Dashboard, Concepts, Quiz, Insights
│   │   ├── hooks/          # useAppContext (global state + API calls)
│   │   └── styles/         # globals.css (Tailwind + custom CSS)
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
└── backend/
    ├── main.py             # FastAPI app + routes
    ├── ml_pipeline.py      # Top-level orchestrator
    ├── data_processing.py  # PDF/text extraction, chunking
    ├── concept_extractor.py # spaCy + RAKE + TF-IDF
    ├── clustering_engine.py # sentence-transformers + FAISS + KMeans
    ├── quiz_generator.py   # MC question generation
    └── requirements.txt
```

---

## Prerequisites

- **Node.js** 18+ and **npm** 9+
- **Python** 3.10+ (3.11 recommended)
- **pip** (comes with Python)

---

## Quick Setup

### 1 — Clone / unzip the project

```bash
cd insightforge
```

### 2 — Frontend setup

```bash
cd frontend
npm install
```

### 3 — Backend setup

```bash
cd ../backend

# Create and activate a virtual environment (recommended)
python -m venv venv
source venv/bin/activate          # macOS/Linux
# venv\Scripts\activate           # Windows

# Install Python dependencies
pip install -r requirements.txt

# Download spaCy English model
python -m spacy download en_core_web_sm

# Download NLTK data
python -c "import nltk; [nltk.download(x) for x in ['stopwords','punkt','punkt_tab']]"
```

> **Note:** The first time you start the backend, `sentence-transformers` will download the `all-MiniLM-L6-v2` model (~90 MB). This is cached automatically for subsequent runs.

---

## Running the Application

### Start the backend (Terminal 1)

```bash
cd backend
source venv/bin/activate     # skip if already active
uvicorn main:app --reload --port 8000
```

Backend available at: `http://localhost:8000`
API docs (Swagger): `http://localhost:8000/docs`

### Start the frontend (Terminal 2)

```bash
cd frontend
npm run dev
```

Frontend available at: `http://localhost:5173`

---

## Routes

| Route | Page |
|---|---|
| `/` | Landing page with animated hero |
| `/dashboard` | Upload material, concept list, AI explanations |
| `/concepts` | Interactive D3 knowledge map |
| `/quiz` | Adaptive multiple-choice quiz |
| `/insights` | ML analytics — frequency, importance, clusters |

---

## Using the App

1. **Open** `http://localhost:5173`
2. Click **"Get Started"** to go to the Dashboard
3. **Upload** a PDF or paste text (lecture notes, research paper, etc.)
4. Wait ~3 seconds for the ML pipeline to run
5. **Explore** the Knowledge Map at `/concepts`
6. **Take** the Smart Quiz at `/quiz`
7. **Review** Learning Insights at `/insights`

> **Demo mode:** If the backend is not running, the app loads with demo ML/AI concept data so you can explore all UI features immediately.

---

## API Reference

### `POST /api/upload`
Upload material and run full pipeline.
- Form field `file`: PDF or TXT file
- Form field `text`: raw text string
- Returns: `{ concepts, relations, quiz, insights, processing_time_ms }`

### `POST /api/explain`
```json
{ "concept": "Backpropagation", "context": ["Neural Networks", "Gradient Descent"] }
```
Returns AI explanation with summary, details, examples, and related concepts.

### `POST /api/generate-quiz`
```json
{ "concepts": ["Neural Networks", "Dropout"], "n_questions": 5 }
```
Returns a fresh MC quiz.

### `GET /api/health`
Returns `{ "status": "ok" }`.

---

## ML Pipeline (Technical Detail)

```
Input Text / PDF
      │
      ▼
┌─────────────────────────────┐
│  data_processing.py         │
│  • pdfplumber extraction     │
│  • clean_text()             │
│  • split_into_chunks()      │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  concept_extractor.py       │
│  • spaCy NER + noun chunks  │
│  • RAKE multi-word phrases  │
│  • TF-IDF importance scores │
│  • Deduplication            │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  clustering_engine.py       │
│  • sentence-transformers    │
│    encode (MiniLM-L6-v2)    │
│  • FAISS IndexFlatIP        │
│  • KMeans clustering        │
│  • Cosine edge building     │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│  quiz_generator.py          │
│  • Template-based MC        │
│  • Difficulty scoring       │
│  • Distractor selection     │
└─────────────────────────────┘
```

---

## Troubleshooting

| Issue | Fix |
|---|---|
| `spacy model not found` | Run `python -m spacy download en_core_web_sm` |
| `NLTK punkt not found` | Run `python -c "import nltk; nltk.download('punkt')"` |
| CORS error in browser | Ensure backend is running on port 8000 |
| `faiss-cpu` install fails | Try `pip install faiss-cpu --no-cache-dir` |
| Slow first request | Model download on first run — wait ~30s |
| Frontend blank page | Run `npm install` then `npm run dev` |

---

## Tech Stack

**Frontend:** React 18 · Vite 5 · Tailwind CSS 3 · Framer Motion 11 · GSAP 3 · D3.js 7 · React Router DOM 6

**Backend:** Python 3.11 · FastAPI · Uvicorn · pdfplumber

**ML:** sentence-transformers · FAISS · scikit-learn · spaCy · RAKE-NLTK · NLTK · NumPy · Pandas
