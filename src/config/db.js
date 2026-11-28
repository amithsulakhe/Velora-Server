import mongoose from 'mongoose';
import { startEmbeddedMongo } from './embeddedMongo.js';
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
  let uri = process.env.MONGODB_URI;
  if (process.env.EMBEDDED_MONGO === 'true' || !uri) {
    uri = await startEmbeddedMongo();
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  logger.info('mongo.connected', safeTarget(uri));
  return uri;
}
