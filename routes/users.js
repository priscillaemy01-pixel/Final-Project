const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../database/models');
const { authenticate, requireAdmin } = require('../middleware/authenticate');
const {
  canManageUser,
  parseId,
  publicUser,
  readBodyFields
} = require('./requestValidation');

const router = express.Router();
const userFields = ['username', 'email', 'password'];
const userFieldTypes = {
  username: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  email: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  password: { validate: (value) => typeof value === 'string', message: 'Must be a string.' }
};

async function createUser(req, res) {
  const fields = readBodyFields(req, res, userFields, userFields, userFieldTypes);
  if (!fields) {
    return;
  }

  if (typeof fields.password !== 'string'
    || fields.password.length < 8
    || Buffer.byteLength(fields.password, 'utf8') > 72) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters and no more than 72 bytes.'
    });
  }

  const passwordHash = await bcrypt.hash(fields.password, 12);
  const user = await User.create({
    username: fields.username,
    email: fields.email,
    passwordHash
  });

  return res.status(201).json(publicUser(user));
}

router.post('/', createUser);

router.get('/', authenticate, requireAdmin, async (req, res) => {
  const users = await User.findAll({
    attributes: { exclude: ['passwordHash'] },
    order: [['id', 'ASC']]
  });
  return res.status(200).json(users);
});

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) {
    return res.status(401).json({ error: 'The authenticated account no longer exists.' });
  }

  return res.status(200).json(publicUser(user));
});

router.get('/:id', authenticate, async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null || !canManageUser(req, res, id)) {
    return;
  }

  const user = await User.findByPk(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  return res.status(200).json(publicUser(user));
});

router.put('/:id', authenticate, async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null || !canManageUser(req, res, id)) {
    return;
  }

  const fields = readBodyFields(req, res, userFields, [], userFieldTypes);
  if (!fields) {
    return;
  }

  if (Object.hasOwn(fields, 'password')
    && (typeof fields.password !== 'string'
      || fields.password.length < 8
      || Buffer.byteLength(fields.password, 'utf8') > 72)) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters and no more than 72 bytes.'
    });
  }

  const user = await User.findByPk(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  const updates = { ...fields };
  if (Object.hasOwn(updates, 'password')) {
    updates.passwordHash = await bcrypt.hash(updates.password, 12);
    delete updates.password;
  }

  await user.update(updates);
  return res.status(200).json(publicUser(user));
});

router.delete('/:id', authenticate, async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null || !canManageUser(req, res, id)) {
    return;
  }

  const user = await User.findByPk(id);
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }

  await user.destroy();
  return res.status(204).end();
});

module.exports = { router, createUser };
