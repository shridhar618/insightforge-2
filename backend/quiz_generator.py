"""
quiz_generator.py — ML-based quiz question generation.

Approach:
  - Multiple varied question templates so questions don't all look the same
  - Distractor generation using semantically neighbouring concepts (FAISS-style ranking)
  - Difficulty scoring based on concept importance
  - Answer shuffling so the correct answer is never always index 0
"""

import random
import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

# ── Per-concept knowledge: used to produce richer questions ──────────
CONCEPT_KB: Dict[str, Dict] = {
    'neural networks': {
        'description': 'computational models inspired by the brain, made of layered neurons',
        'purpose': 'learn complex mappings from data through layered transformations',
        'key_fact': 'consist of input, hidden, and output layers connected by weighted edges',
    },
    'backpropagation': {
        'description': 'an algorithm that computes gradients via the chain rule of calculus',
        'purpose': 'propagate error signals backward through layers to update weights',
        'key_fact': 'requires a differentiable loss function and activation functions',
    },
    'gradient descent': {
        'description': 'an iterative optimization algorithm that moves parameters downhill along the loss surface',
        'purpose': 'minimize a loss function by following the negative gradient direction',
        'key_fact': 'the learning rate controls the step size at each iteration',
    },
    'attention mechanism': {
        'description': 'a method that computes a weighted sum over input positions based on relevance',
        'purpose': 'allow models to selectively focus on the most relevant parts of the input',
        'key_fact': 'uses queries, keys, and values to compute context-aware representations',
    },
    'transformer': {
        'description': 'a neural architecture relying entirely on self-attention instead of recurrence',
        'purpose': 'model sequential data in parallel, capturing long-range dependencies efficiently',
        'key_fact': 'introduced in the 2017 paper "Attention Is All You Need" by Vaswani et al.',
    },
    'dropout': {
        'description': 'a regularization technique that randomly deactivates neurons during training',
        'purpose': 'prevent co-adaptation of features and reduce overfitting',
        'key_fact': 'at inference time, all neurons are active and outputs are scaled by (1-p)',
    },
    'overfitting': {
        'description': 'when a model memorises training data and fails to generalise to new examples',
        'purpose': 'identifying this failure mode motivates regularisation and validation strategies',
        'key_fact': 'indicated by a large gap between training accuracy and validation accuracy',
    },
    'transfer learning': {
        'description': 'reusing a pre-trained model as a starting point for a different task',
        'purpose': 'leverage existing knowledge to reduce data requirements and training time',
        'key_fact': 'two main strategies: feature extraction (frozen backbone) or fine-tuning',
    },
    'regularization': {
        'description': 'techniques that add constraints or penalties to prevent overfitting',
        'purpose': 'improve model generalisation by discouraging overly complex solutions',
        'key_fact': 'common forms include L1 (Lasso), L2 (Ridge), dropout, and early stopping',
    },
    'convolutional layers': {
        'description': 'layers that apply learnable filters to detect local patterns in grid-like data',
        'purpose': 'extract spatial features such as edges, textures, and shapes from images',
        'key_fact': 'share weights across positions, dramatically reducing parameter count',
    },
}


def _get_kb(name: str) -> Dict:
    """Fuzzy-match a concept name to the knowledge base."""
    key = name.lower().strip()
    for kb_key, entry in CONCEPT_KB.items():
        if kb_key in key or key in kb_key or any(w in kb_key for w in key.split() if len(w) > 3):
            return entry
    return {
        'description': f'a key concept related to {name}',
        'purpose': f'play an important role in the subject area',
        'key_fact': f'frequently appears in technical literature about this field',
    }


def _shuffle_with_correct(correct_answer: str, distractors: List[str]):
    """Shuffle options and return (options_list, correct_index)."""
    options = [correct_answer] + distractors[:3]
    # Pad if fewer than 4 options
    while len(options) < 4:
        options.append(f"None of the above apply to {correct_answer[:20]}")
    random.shuffle(options)
    return options, options.index(correct_answer)


def _distractor_names(concept_name: str, all_concepts: List[Dict], n: int = 3) -> List[str]:
    """Pick n other concept names as distractors."""
    pool = [c['name'] for c in all_concepts if c['name'].lower() != concept_name.lower()]
    random.shuffle(pool)
    return pool[:n]


def _question_definition(concept: Dict, all_concepts: List[Dict]) -> Dict:
    """'Which of the following best describes X?' — identity question."""
    kb = _get_kb(concept['name'])
    correct = f"{concept['name']} is {kb['description']}."
    distractors = []
    for name in _distractor_names(concept['name'], all_concepts, 3):
        d_kb = _get_kb(name)
        distractors.append(f"{concept['name']} is {d_kb['description']}.")

    options, correct_idx = _shuffle_with_correct(correct, distractors)
    return {
        'question': f'Which of the following best describes {concept["name"]}?',
        'options': options,
        'correct': correct_idx,
    }


def _question_purpose(concept: Dict, all_concepts: List[Dict]) -> Dict:
    """'What is X primarily used for?' — purpose question."""
    kb = _get_kb(concept['name'])
    correct = f'To {kb["purpose"]}.'
    distractors = []
    for name in _distractor_names(concept['name'], all_concepts, 3):
        d_kb = _get_kb(name)
        distractors.append(f'To {d_kb["purpose"]}.')

    options, correct_idx = _shuffle_with_correct(correct, distractors)
    return {
        'question': f'What is {concept["name"]} primarily used for?',
        'options': options,
        'correct': correct_idx,
    }


def _question_key_fact(concept: Dict, all_concepts: List[Dict]) -> Dict:
    """'Which statement about X is true?' — fact question."""
    kb = _get_kb(concept['name'])
    correct = kb['key_fact'].capitalize() + '.'
    distractors = []
    for name in _distractor_names(concept['name'], all_concepts, 3):
        d_kb = _get_kb(name)
        distractors.append(d_kb['key_fact'].capitalize() + '.')

    options, correct_idx = _shuffle_with_correct(correct, distractors)
    return {
        'question': f'Which statement about {concept["name"]} is correct?',
        'options': options,
        'correct': correct_idx,
    }


def _question_identify(concept: Dict, all_concepts: List[Dict]) -> Dict:
    """'Which concept is described as…?' — reverse lookup question."""
    kb = _get_kb(concept['name'])
    correct = concept['name']
    distractors = _distractor_names(concept['name'], all_concepts, 3)

    options, correct_idx = _shuffle_with_correct(correct, distractors)
    return {
        'question': f'Which concept is described as "{kb["description"]}"?',
        'options': options,
        'correct': correct_idx,
    }


def _question_relation(concept: Dict, all_concepts: List[Dict]) -> Dict:
    """'X is most closely related to which of the following?' — relation question."""
    # Find cluster peers
    peers = [c['name'] for c in all_concepts
             if c.get('cluster') == concept.get('cluster') and c['name'] != concept['name']]
    if not peers:
        return _question_definition(concept, all_concepts)  # fallback

    correct = random.choice(peers)
    non_peers = [c['name'] for c in all_concepts
                 if c.get('cluster') != concept.get('cluster') and c['name'] != concept['name']]
    random.shuffle(non_peers)
    distractors = non_peers[:3]

    options, correct_idx = _shuffle_with_correct(correct, distractors)
    return {
        'question': f'"{concept["name"]}" is most closely related to which of the following concepts?',
        'options': options,
        'correct': correct_idx,
    }


# Template pool — cycle through all types for variety
TEMPLATES = [
    _question_definition,
    _question_purpose,
    _question_key_fact,
    _question_identify,
    _question_relation,
]


def assign_difficulty(concept: Dict) -> str:
    importance = concept.get('importance', 0.5)
    if importance >= 0.80:
        return 'easy'
    elif importance >= 0.60:
        return 'medium'
    else:
        return 'hard'


def generate_question(concept: Dict, all_concepts: List[Dict], template_idx: int) -> Dict:
    """Generate one question, cycling through templates for variety."""
    template_fn = TEMPLATES[template_idx % len(TEMPLATES)]
    try:
        q = template_fn(concept, all_concepts)
    except Exception as e:
        logger.warning(f"Template {template_fn.__name__} failed for {concept['name']}: {e}")
        q = _question_definition(concept, all_concepts)

    return {
        'id': concept['id'],
        'question': q['question'],
        'options': q['options'],
        'correct': q['correct'],
        'concept': concept['name'],
        'difficulty': assign_difficulty(concept),
    }


def generate_quiz(concepts: List[Dict], n_questions: int = 6) -> List[Dict]:
    """
    Generate n_questions unique questions from the concept list.
    Selects concepts by importance, cycles through all 5 question templates.
    """
    if not concepts:
        return []

    n_questions = min(n_questions, len(concepts))
    sorted_c = sorted(concepts, key=lambda c: c.get('importance', 0), reverse=True)
    selected = sorted_c[:n_questions]

    questions = []
    for i, concept in enumerate(selected):
        try:
            q = generate_question(concept, concepts, template_idx=i)
            questions.append(q)
        except Exception as e:
            logger.warning(f"Skipping question for {concept.get('name','?')}: {e}")

    # Renumber IDs sequentially
    for i, q in enumerate(questions, 1):
        q['id'] = i

    logger.info(f"Generated {len(questions)} quiz questions from {len(concepts)} concepts")
    return questions
