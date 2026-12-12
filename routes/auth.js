const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../database/models');
const { createUser } = require('./users');

const router = express.Router();

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before using authenticated routes.');
  }

  return process.env.JWT_SECRET;
}

router.post('/register', createUser);

router.post('/login', async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || typeof body.email !== 'string'
    || typeof body.password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = await User.findOne({
    where: { email: body.email.trim().toLowerCase() }
  });
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = jwt.sign(
    { sub: String(user.id) },
    getJwtSecret(),
    { expiresIn: '1h' }
  );

  return res.status(200).json({ token });
});

module.exports = router;
