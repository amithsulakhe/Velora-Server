import { loadEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';
import { logger } from './utils/logger.js';

loadEnv();
await connectDB();

if (!process.env.VERCEL) {
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => {
    logger.info('server.listen', { port });
  });
}
