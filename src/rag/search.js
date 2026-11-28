import { KnowledgeDocument } from '../models/KnowledgeDocument.js';
import { logger } from '../utils/logger.js';
import { embedQuery, hasEmbeddingKey } from './embeddings.js';

function cosine(a, b) {
  if (!a?.length || !b?.length || a.length !== b.length) return 0;
  let dot = 0;
  let left = 0;
  let right = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    left += a[i] * a[i];
    right += b[i] * b[i];
  }
  return dot / (Math.sqrt(left) * Math.sqrt(right) + 1e-9);
}

function keywordScore(doc, query) {
  const terms = String(query).toLowerCase().split(/[^a-z0-9]+/).filter((term) => term.length > 2);
  const haystack = `${doc.title} ${doc.category} ${(doc.tags || []).join(' ')} ${doc.content}`.toLowerCase();
  return terms.reduce((score, term) => score + (haystack.includes(term) ? 1 : 0), 0);
}

function present(doc, score, mode) {
  return {
    title: doc.title,
    category: doc.category,
    content: doc.content,
    score: Number(score.toFixed(4)),
    retrieval: mode,
  };
}

async function vectorSearch(embedding, limit) {
  return KnowledgeDocument.aggregate([
    {
      $vectorSearch: {
        index: process.env.VECTOR_INDEX_NAME || 'knowledge_vector_index',
        path: 'embedding',
        queryVector: embedding,
        numCandidates: Math.max(limit * 10, 40),
        limit,
      },
    },
    {
      $project: {
        title: 1,
        category: 1,
        content: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ]);
}

export async function searchKnowledgeBase(query, limit = 4) {
  const text = String(query || '').trim();
  if (!text) return { matches: [], retrieval: 'none' };
  const capped = Math.max(1, Math.min(limit, 6));

  if (hasEmbeddingKey()) {
    try {
      const embedding = await embedQuery(text);
      try {
        const atlas = await vectorSearch(embedding, capped);
        if (atlas.length) {
          return {
            retrieval: 'atlas_vector',
            matches: atlas.map((doc) => present(doc, doc.score || 0, 'atlas_vector')),
          };
        }
      } catch (error) {
        logger.info('rag.vector_fallback', { message: error.message });
      }

      const docs = await KnowledgeDocument.find({ embeddingModel: { $ne: null } })
        .select('+embedding title category content tags')
        .lean();
      const scored = docs
        .map((doc) => ({ doc, score: cosine(embedding, doc.embedding) }))
        .filter((entry) => entry.score > 0.2)
        .sort((a, b) => b.score - a.score)
        .slice(0, capped);
      if (scored.length) {
        return {
          retrieval: 'cosine',
          matches: scored.map((entry) => present(entry.doc, entry.score, 'cosine')),
        };
      }
    } catch (error) {
      logger.warn('rag.embed_failed', { message: error.message });
    }
  }

  const docs = await KnowledgeDocument.find().select('title category content tags').lean();
  const scored = docs
    .map((doc) => ({ doc, score: keywordScore(doc, text) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, capped);
  return {
    retrieval: scored.length ? 'keyword' : 'none',
    matches: scored.map((entry) => present(entry.doc, entry.score, 'keyword')),
  };
}
