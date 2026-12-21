import { verifyAuthToken } from '../services/authService.js';
import { repo } from '../services/repository.js';

function extractToken(req) {
  if (req.cookies?.sc_token) return req.cookies.sc_token;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const payload = verifyAuthToken(token);
    req.user = await repo.findUserById(payload.sub);
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    const payload = verifyAuthToken(token);
    const user = await repo.findUserById(payload.sub);
    if (!user) return res.status(401).json({ error: 'User session expired. Please sign in again.' });
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}
