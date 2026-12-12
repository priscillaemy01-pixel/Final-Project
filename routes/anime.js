const express = require('express');
const { Anime } = require('../database/models');
const { authenticate, requireAdmin } = require('../middleware/authenticate');
const { parseId, readBodyFields } = require('./requestValidation');

const router = express.Router();
const animeFields = [
  'title',
  'genre',
  'releaseDate',
  'episodeCount',
  'description',
  'ageSuitability'
];
const requiredAnimeFields = [
  'title',
  'genre',
  'episodeCount',
  'description',
  'ageSuitability'
];
const animeFieldTypes = {
  title: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  genre: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  releaseDate: {
    validate: (value) => value === null || typeof value === 'string',
    message: 'Must be a date string or null.'
  },
  episodeCount: {
    validate: (value) => typeof value === 'number' && Number.isInteger(value),
    message: 'Must be an integer.'
  },
  description: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  ageSuitability: { validate: (value) => typeof value === 'string', message: 'Must be a string.' }
};

router.get('/', async (req, res) => {
  const anime = await Anime.findAll({ order: [['title', 'ASC']] });
  return res.status(200).json(anime);
});

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) {
    return;
  }

  const anime = await Anime.findByPk(id);
  if (!anime) {
    return res.status(404).json({ error: 'Anime not found.' });
  }

  return res.status(200).json(anime);
});

router.post('/', authenticate, requireAdmin, async (req, res) => {
  const fields = readBodyFields(req, res, animeFields, requiredAnimeFields, animeFieldTypes);
  if (!fields) {
    return;
  }

  const anime = await Anime.create(fields);
  return res.status(201).json(anime);
});

router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) {
    return;
  }

  const fields = readBodyFields(req, res, animeFields, [], animeFieldTypes);
  if (!fields) {
    return;
  }

  const anime = await Anime.findByPk(id);
  if (!anime) {
    return res.status(404).json({ error: 'Anime not found.' });
  }

  await anime.update(fields);
  return res.status(200).json(anime);
});

router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) {
    return;
  }

  const anime = await Anime.findByPk(id);
  if (!anime) {
    return res.status(404).json({ error: 'Anime not found.' });
  }

  await anime.destroy();
  return res.status(204).end();
});

module.exports = router;
