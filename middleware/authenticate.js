const jwt = require('jsonwebtoken');
const { User } = require('../database/models');

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before using authenticated routes.');
  }

  return process.env.JWT_SECRET;
}

async function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return res.status(401).json({ error: 'A valid bearer token is required.' });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], getJwtSecret());
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'The token is invalid or expired.' });
    }

    return next(error);
  }

  const id = payload && typeof payload === 'object' ? Number(payload.sub) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    return res.status(401).json({ error: 'The token is invalid or expired.' });
  }

  const user = await User.findByPk(id, { attributes: ['id', 'role'] });
  if (!user) {
    return res.status(401).json({ error: 'The token is invalid or expired.' });
  }

  req.user = { id: user.id, role: user.role };
  return next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Administrator access is required.' });
  }

  return next();
}

module.exports = { authenticate, requireAdmin };
