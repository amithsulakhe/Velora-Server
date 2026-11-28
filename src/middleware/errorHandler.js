import { logger } from '../utils/logger.js';
import { publicError } from '../utils/errors.js';

export function notFound(_req, res) {
  res.status(404).json({ error: 'That route does not exist.', code: 'NOT_FOUND' });
}

export function errorHandler(error, _req, res, _next) {
  const parsed = publicError(error);
  if (parsed.status >= 500) {
    logger.error('http.exception', { message: error.message });
  }
  res.status(parsed.status).json(parsed.body);
}
