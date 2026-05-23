"""
main.py — InsightForge AI FastAPI backend

Routes:
  POST /api/upload          — Upload PDF/text, run full ML pipeline
  POST /api/explain         — Get AI explanation for a concept
  POST /api/generate-quiz   — Generate quiz from a concept list
  GET  /api/health          — Health check
"""

import logging
import os
from contextlib import asynccontextmanager
from typing import List, Optional

import nltk
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from data_processing import extract_text_from_pdf
from ml_pipeline import run_pipeline
from quiz_generator import generate_quiz

# ── Logging setup ─────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s %(levelname)s %(name)s — %(message)s',
)
logger = logging.getLogger(__name__)


# ── Pydantic request/response models ──────────────────────────────
class ExplainRequest(BaseModel):
    concept: str
    context: List[str] = []


class QuizRequest(BaseModel):
    concepts: List[str]
    n_questions: int = 6


class ExplainResponse(BaseModel):
    concept: str
    summary: str
    details: str
    examples: List[str]
    related: List[str]


# ── Static explanation knowledge base ─────────────────────────────
# Used when an external LLM is not configured.
# In production, replace with an OpenAI / Anthropic API call.
EXPLANATION_KB = {
    'neural networks': {
        'summary': 'Neural Networks are computational models loosely inspired by the biological brain. They consist of layers of interconnected nodes (neurons) that transform input data through learned weight matrices.',
        'details': 'Each neuron applies a weighted sum followed by a non-linear activation function. By stacking many layers and training with backpropagation, these networks can approximate arbitrarily complex functions — a property known as the universal approximation theorem.',
        'examples': [
            'A 3-layer feedforward network trained on MNIST achieves >98% accuracy on handwritten digit recognition.',
            'Deep ResNets with 150+ layers power modern image classification on ImageNet.',
        ],
    },
    'backpropagation': {
        'summary': 'Backpropagation is the algorithm that computes gradients of the loss function with respect to every weight in a neural network by applying the chain rule of calculus in reverse.',
        'details': 'During the forward pass, each layer computes its output. During the backward pass, the error signal flows from the output layer back through each layer, computing partial derivatives used to update weights via gradient descent.',
        'examples': [
            'In a 2-layer MLP, backprop computes ∂L/∂W₂ directly, then uses it to derive ∂L/∂W₁ via the chain rule.',
            'Vanishing gradients in deep networks led to architectures like ResNet that add skip connections.',
        ],
    },
    'transformer': {
        'summary': 'The Transformer is a neural architecture that replaces recurrence with self-attention, enabling parallelized sequence modeling and capturing long-range dependencies more effectively.',
        'details': 'Introduced in "Attention Is All You Need" (Vaswani et al., 2017), the Transformer uses multi-head self-attention and position-wise feed-forward layers arranged in an encoder-decoder structure. Positional encodings are added since the model has no inherent notion of sequence order.',
        'examples': [
            'GPT-4 uses a decoder-only Transformer with billions of parameters fine-tuned via RLHF.',
            'BERT uses a bidirectional encoder Transformer pre-trained on masked language modeling.',
        ],
    },
    'attention mechanism': {
        'summary': 'Attention allows a model to dynamically focus on different parts of the input when producing each output element, rather than compressing the entire context into a fixed vector.',
        'details': 'Given queries Q, keys K, and values V, attention computes: Attention(Q,K,V) = softmax(QKᵀ/√d_k)V. The softmax over dot products creates a probability distribution that weights the value vectors.',
        'examples': [
            'In machine translation, attention lets the decoder focus on relevant source words when generating each target word.',
            'Vision Transformers apply attention to image patches, achieving competitive results with CNNs.',
        ],
    },
    'gradient descent': {
        'summary': 'Gradient Descent is an iterative first-order optimization algorithm that minimizes a loss function by repeatedly updating parameters in the direction of the negative gradient.',
        'details': 'The update rule is: θ ← θ − η·∇L(θ), where η is the learning rate. Variants include SGD (stochastic, one sample at a time), mini-batch GD, and adaptive methods like Adam which scale gradients per-parameter.',
        'examples': [
            'Adam optimizer combines momentum and RMSProp to adapt per-parameter learning rates, widely used in deep learning.',
            'Learning rate schedules (cosine annealing, warmup) are critical for stable convergence in large models.',
        ],
    },
    'dropout': {
        'summary': 'Dropout is a regularization technique that randomly sets a fraction p of neuron activations to zero during each training step, preventing the network from co-adapting features.',
        'details': 'At inference time all neurons are active, but their weights are scaled by (1-p) to maintain the expected activation magnitude. Dropout can be interpreted as training an ensemble of 2^N sub-networks.',
        'examples': [
            'Applying 50% dropout to fully-connected layers in AlexNet reduced test error significantly versus no regularization.',
            'Variational dropout and concrete dropout extend the technique with learned drop rates.',
        ],
    },
    'transfer learning': {
        'summary': 'Transfer Learning reuses weights from a model trained on a large source task as initialization for a smaller target task, dramatically reducing the data and compute needed.',
        'details': 'Two common strategies: (1) Feature extraction — freeze all pre-trained layers and only train a new head. (2) Fine-tuning — unfreeze some/all layers and continue training with a small learning rate on the target data.',
        'examples': [
            'ResNet-50 pre-trained on ImageNet, fine-tuned on a 500-sample medical imaging dataset, outperforms training from scratch.',
            'GPT-style language models are pre-trained on web text then fine-tuned for specific applications.',
        ],
    },
}


def get_explanation(concept_name: str, context_concepts: List[str]) -> ExplainResponse:
    """
    Build a rich explanation for a concept.
    1. Check the static KB for known ML/CS concepts.
    2. If not found, synthesise from the context_concepts list provided by the frontend
       (these are the actual concepts extracted from the user's uploaded document).
    """
    key = concept_name.lower().strip()
    entry = None

    # Fuzzy match against the KB
    for kb_key, data in EXPLANATION_KB.items():
        kb_words = set(kb_key.split())
        concept_words = set(key.split())
        # Match if any meaningful word overlaps or one string contains the other
        if kb_key in key or key in kb_key or len(kb_words & concept_words) >= 1:
            entry = data
            break

    # Related concepts = others in the context list (not self)
    related = [c for c in context_concepts if c.lower().strip() != key][:5]

    if entry:
        return ExplainResponse(
            concept=concept_name,
            summary=entry['summary'],
            details=entry['details'],
            examples=entry['examples'],
            related=related,
        )

    # ── Dynamic fallback: synthesise from the document context ────────
    # Build a meaningful explanation from the surrounding concepts
    related_snippet = ", ".join(related[:3]) if related else "related topics in your material"

    return ExplainResponse(
        concept=concept_name,
        summary=(
            f"{concept_name} is a key concept identified in your uploaded material. "
            f"It was extracted by the NLP pipeline as a semantically significant term "
            f"within the context of {related_snippet}."
        ),
        details=(
            f"This concept appears in the same knowledge cluster as {related_snippet}. "
            f"Understanding {concept_name} in relation to these topics will help you build "
            f"a more complete mental model of the subject. Pay attention to how the author "
            f"uses this term in context — it often connects to the broader themes of the document."
        ),
        examples=[
            f"Look for {concept_name} in sections that discuss {related[0] if related else 'core theory'} — "
            f"that's typically where it plays the most critical role.",
            f"Try explaining {concept_name} in your own words and compare it with "
            f"{related[1] if len(related) > 1 else 'other concepts in the map'} to solidify the distinction.",
        ],
        related=related,
    )


# ── App lifespan: warm up heavy models on startup ─────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Warming up ML models…")
    try:
        from clustering_engine import _get_encoder
        _get_encoder()
        logger.info("SentenceTransformer loaded ✓")
    except Exception as e:
        logger.warning(f"Model warm-up failed (non-fatal): {e}")
    yield
    logger.info("Shutdown complete.")


# ── FastAPI app ────────────────────────────────────────────────────
app = FastAPI(
    title="InsightForge AI API",
    description="Visual learning intelligence — concept extraction, knowledge mapping, quiz generation",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Routes ─────────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "InsightForge AI"}


@app.post("/api/upload")
async def upload_material(
    file: Optional[UploadFile] = File(default=None),
    text: Optional[str] = Form(default=None),
):
    """
    Accept a PDF file or raw text, run the full ML pipeline,
    return concepts, knowledge graph edges, quiz, and insights.
    """
    raw_text = ""

    if file and file.filename:
        contents = await file.read()
        filename_lower = file.filename.lower()

        if filename_lower.endswith('.pdf'):
            try:
                raw_text = extract_text_from_pdf(contents)
            except ValueError as e:
                raise HTTPException(status_code=422, detail=str(e))
        elif filename_lower.endswith('.txt'):
            raw_text = contents.decode('utf-8', errors='replace')
        else:
            raise HTTPException(status_code=415, detail="Only PDF and TXT files are supported.")

    elif text:
        raw_text = text
    else:
        raise HTTPException(status_code=400, detail="Provide either a file or text body.")

    if len(raw_text.strip()) < 50:
        raise HTTPException(status_code=422, detail="Extracted text is too short to analyze.")

    try:
        result = await run_pipeline(raw_text)
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"Pipeline error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal pipeline error. Check server logs.")


@app.post("/api/explain", response_model=ExplainResponse)
async def explain_concept(req: ExplainRequest):
    """Return an explanation, examples, and related concepts for a given concept name."""
    if not req.concept.strip():
        raise HTTPException(status_code=400, detail="Concept name cannot be empty.")
    return get_explanation(req.concept, req.context)


@app.post("/api/generate-quiz")
async def generate_quiz_endpoint(req: QuizRequest):
    """
    Generate a quiz from a list of concept name strings.
    Used when the frontend already has concepts but needs a fresh quiz.
    """
    if not req.concepts:
        raise HTTPException(status_code=400, detail="No concepts provided.")

    # Build minimal concept dicts for the quiz generator
    concept_dicts = [
        {'id': i + 1, 'name': name, 'importance': 0.7, 'frequency': 5, 'cluster': 0}
        for i, name in enumerate(req.concepts[:20])
    ]
    questions = generate_quiz(concept_dicts, n_questions=min(req.n_questions, 10))
    return {"questions": questions}
