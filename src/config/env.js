import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export function loadEnv() {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET is required');
    }
    process.env.JWT_SECRET = 'dev-only-velora-secret-change-me';
  }
  if (!process.env.OPENAI_MODEL) process.env.OPENAI_MODEL = 'gpt-5.4-mini';
  if (!process.env.OPENAI_EMBEDDING_MODEL) {
    process.env.OPENAI_EMBEDDING_MODEL = 'text-embedding-3-small';
  }
  if (!process.env.VECTOR_INDEX_NAME) {
    process.env.VECTOR_INDEX_NAME = 'knowledge_vector_index';
  }
  if (!process.env.CLIENT_ORIGIN) process.env.CLIENT_ORIGIN = 'http://localhost:5173';
  if (!process.env.PORT) process.env.PORT = '5000';
}
