import mongoose from 'mongoose';
import { logger } from '../utils/logger.js';

function safeTarget(uri) {
  try {
    const parsed = new URL(uri);
    return { host: parsed.host, database: parsed.pathname.replace('/', '') };
  } catch {
    return { host: 'unknown' };
  }
}

export async function connectDB() {
  if (mongoose.connection.readyState === 1) return process.env.MONGODB_URI;

  let uri = process.env.MONGODB_URI;
  const onVercel = Boolean(process.env.VERCEL);
  if (onVercel && !uri) {
    throw new Error('MONGODB_URI is required when the API runs on Vercel.');
  }
  if (!onVercel && (process.env.EMBEDDED_MONGO === 'true' || !uri)) {
    const { startEmbeddedMongo } = await import('./embeddedMongo.js');
    uri = await startEmbeddedMongo();
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  logger.info('mongo.connected', safeTarget(uri));
  return uri;
}
