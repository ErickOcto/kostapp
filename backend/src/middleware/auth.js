// Stateless auth (NFR3): the server keeps no session. Every request carries a
// signed JWT, so any backend VM behind the load balancer can verify it.
const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils');

const SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, SECRET, { expiresIn: EXPIRES_IN });
}

function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Login required'));
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = { id: payload.sub, role: payload.role, name: payload.name };
    next();
  } catch {
    next(new HttpError(401, 'Session expired or invalid, please log in again'));
  }
}

function requireRole(role) {
  return (req, _res, next) => {
    if (!req.user || req.user.role !== role) return next(new HttpError(403, 'You do not have access to this resource'));
    next();
  };
}

module.exports = { signToken, authenticate, requireRole };
