import { User } from '../models/User.js';
import { verifyToken } from '../services/authService.js';

async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const payload = verifyToken(token);
  return User.findById(payload.sub).select('-passwordHash');
}

export async function requireAuth(req, res, next) {
  try {
    const user = await userFromRequest(req);
    if (!user) return res.status(401).json({ error: 'Please log in to continue.', code: 'AUTH_REQUIRED' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.', code: 'AUTH_REQUIRED' });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    req.user = await userFromRequest(req);
  } catch {
    req.user = null;
  }
  return next();
}
