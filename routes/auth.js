const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { RevokedToken, User } = require('../database/models');
const { authenticate } = require('../middleware/authenticate');
const { createUser } = require('./users');
const { readBodyFields } = require('./requestValidation');

const router = express.Router();
const loginFields = ['email', 'password'];
const loginFieldTypes = {
  email: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  password: { validate: (value) => typeof value === 'string', message: 'Must be a string.' }
};

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be configured before using authenticated routes.');
  }

  return process.env.JWT_SECRET;
}

router.post('/register', createUser);

router.post('/login', async (req, res) => {
  const body = readBodyFields(req, res, loginFields, loginFields, loginFieldTypes);
  if (!body) {
    return;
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

router.post('/logout', authenticate, async (req, res) => {
  await RevokedToken.destroy({
    where: { expiresAt: { [Op.lte]: new Date() } }
  });
  await RevokedToken.findOrCreate({
    where: { tokenHash: req.authTokenHash },
    defaults: { expiresAt: req.authTokenExpiresAt }
  });

  return res.status(204).end();
});

module.exports = router;
