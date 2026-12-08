const jwt = require('jsonwebtoken');
const config = require('../config');
const store = require('../data/store');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    config.jwtSecret,
    { expiresIn: user.role === 'admin' ? '7d' : '30d' }
  );
}

// Returns the signed-in user for a request, or null. Tokens issued before the
// user's last password change are rejected.
function userFromRequest(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const decoded = jwt.verify(header.slice(7), config.jwtSecret);
    const record = store.getUserRecord(decoded.id);
    if (!record) return null;
    if (record.passwordChangedAt && decoded.iat * 1000 < new Date(record.passwordChangedAt).getTime() - 1000) return null;
    return store.getUserById(decoded.id);
  } catch {
    return null;
  }
}

function protect(req, res, next) {
  const user = userFromRequest(req);
  if (!user) return res.status(401).json({ message: 'Please sign in again' });
  req.user = user;
  next();
}

function optionalUser(req, res, next) {
  req.user = userFromRequest(req);
  next();
}

function adminOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  res.status(403).json({ message: 'Access denied: Admin privileges required' });
}

// Simple in-memory limiter for login attempts (per IP + email).
const attempts = new Map();
function loginLimiter(req, res, next) {
  const key = `${req.ip}|${String((req.body && req.body.email) || '').trim().toLowerCase()}`;
  const nowMs = Date.now();
  const entry = attempts.get(key) || { count: 0, first: nowMs };
  if (nowMs - entry.first > 15 * 60 * 1000) {
    entry.count = 0;
    entry.first = nowMs;
  }
  if (entry.count >= 10) {
    return res.status(429).json({ message: 'Too many sign-in attempts. Please wait 15 minutes and try again.' });
  }
  entry.count += 1;
  attempts.set(key, entry);
  res.on('finish', () => {
    if (res.statusCode < 400) attempts.delete(key);
  });
  next();
}

module.exports = { generateToken, protect, optionalUser, adminOnly, loginLimiter, userFromRequest };
