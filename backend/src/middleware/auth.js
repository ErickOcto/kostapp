// Stateless auth (NFR3): the server keeps no session. Every request carries a
// signed JWT, so any backend VM behind the load balancer can verify it.
const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../utils');

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return next(new HttpError(401, 'Login required'));
  try {
    const payload = jwt.verify(token, config.jwtSecret);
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
