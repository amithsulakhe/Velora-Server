import OpenAI from 'openai';
import { AppError } from '../utils/errors.js';

let client;

function openai() {
  if (!process.env.OPENAI_API_KEY) {
    throw new AppError('OPENAI_API_KEY is not configured.', 503, 'ASSISTANT_UNAVAILABLE');
  }
  if (!client) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

export async function embedTexts(texts) {
  const response = await openai().embeddings.create({
    model: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
    input: texts,
  });
  return response.data
    .sort((a, b) => a.index - b.index)
    .map((item) => item.embedding);
}

export async function embedQuery(text) {
  const [embedding] = await embedTexts([text]);
  return embedding;
}

export function hasEmbeddingKey() {
  return Boolean(process.env.OPENAI_API_KEY);
}
