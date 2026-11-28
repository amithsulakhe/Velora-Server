import { loadEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

loadEnv();

const app = createApp();
await connectDB();

const port = Number(process.env.PORT || 5000);
app.listen(port, () => {
  logger.info('server.listen', { port });
});
