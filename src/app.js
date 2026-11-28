import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { loadEnv } from './config/env.js';
import { connectDB } from './config/db.js';

loadEnv();

let database;
function ensureDatabase() {
  if (!database) {
    database = connectDB().catch((error) => {
      database = undefined;
      throw error;
    });
  }
  return database;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(cors({
    origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(','),
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb' }));
  app.get('/', (_req, res) => {
    res.json({ ok: true, service: 'velora', health: '/api/health' });
  });
  app.use((req, _res, next) => {
    if (req.path === '/api/health') return next();
    ensureDatabase().then(() => next(), next);
  });
  app.use('/api', routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

const app = createApp();
export default app;
