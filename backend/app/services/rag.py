"""Lexical retrieval over knowledge chunks (BM25-style scoring).

Sarvam's current model catalog does not expose a standalone embedding endpoint,
so retrieval is lexical until one is available. The interface is intentionally
chunk-based so a vector scorer can be added without changing callers.
"""
import math
import re
from collections import Counter
from typing import Any, Iterable

STOPWORDS = {
    "a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "is", "are", "was", "were",
    "be", "been", "with", "at", "by", "from", "as", "it", "this", "that", "these", "those",
    "what", "which", "who", "how", "when", "where", "why", "can", "could", "should", "would",
    "do", "does", "did", "i", "you", "we", "they", "he", "she", "my", "your", "our",
}

WORD_RE = re.compile(r"[\w\u0900-\u0DFF\u0A00-\u0D7F]+", re.UNICODE)


def tokenize(text: str) -> list[str]:
    return [t for t in WORD_RE.findall(text.lower()) if len(t) > 1 and t not in STOPWORDS]


def rank_chunks(query: str, chunks: Iterable[dict[str, Any]], top_k: int = 5) -> list[dict[str, Any]]:
    """chunks: iterable of dicts with at least {id, content}. Returns top matches with `score`."""
    items = [dict(c) for c in chunks]
    if not items:
        return []
    query_terms = tokenize(query)
    if not query_terms:
        return []

    tokenized = [tokenize(str(c["content"])) for c in items]
    n = len(items)
    document_frequency = Counter()
    query_set = set(query_terms)
    for toks in tokenized:
        for term in set(toks) & query_set:
            document_frequency[term] += 1

    scored: list[dict[str, Any]] = []
    lowered_query = query.lower().strip()
    for chunk, toks in zip(items, tokenized):
        tf = Counter(toks)
        score = 0.0
        for term in query_terms:
            freq = tf.get(term, 0)
            if not freq:
                continue
            idf = math.log((n + 1) / (document_frequency.get(term, 0) + 1)) + 1
            score += (1 + math.log(freq)) * idf
        if score <= 0:
            continue
        content_lower = str(chunk["content"]).lower()
        if lowered_query and lowered_query in content_lower:
            score += 2.5
        chunk["score"] = round(score, 3)
        scored.append(chunk)

    scored.sort(key=lambda c: c["score"], reverse=True)
    return scored[: max(1, top_k)]


def build_context(results: list[dict[str, Any]], max_chars: int = 3500) -> str:
    """Format retrieval results for inclusion in an LLM prompt."""
    parts: list[str] = []
    used = 0
    for r in results:
        block = f"[{r.get('documentName', 'document')}]\n{r.get('content', '')}"
        if used + len(block) > max_chars:
            break
        parts.append(block)
        used += len(block)
    return "\n\n---\n\n".join(parts)
