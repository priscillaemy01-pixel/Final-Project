const express = require('express');
const { Anime, Watchlist } = require('../database/models');
const { authenticate } = require('../middleware/authenticate');
const { parseId, readBodyFields } = require('./requestValidation');

const router = express.Router();
const watchlistFields = [
  'animeId',
  'status',
  'currentEpisode',
  'personalRating',
  'isFavorite'
];
const editableWatchlistFields = watchlistFields.filter((field) => field !== 'animeId');
const animeInclude = [{ model: Anime, as: 'anime' }];
const watchlistFieldTypes = {
  animeId: {
    validate: (value) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0,
    message: 'Must be a positive integer.'
  },
  status: { validate: (value) => typeof value === 'string', message: 'Must be a string.' },
  currentEpisode: {
    validate: (value) => typeof value === 'number' && Number.isInteger(value),
    message: 'Must be an integer.'
  },
  personalRating: {
    validate: (value) => value === null || (typeof value === 'number' && Number.isInteger(value)),
    message: 'Must be an integer or null.'
  },
  isFavorite: { validate: (value) => typeof value === 'boolean', message: 'Must be a boolean.' }
};

router.use(authenticate);

router.get('/', async (req, res) => {
  const entries = await Watchlist.findAll({
    where: { userId: req.user.id },
    include: animeInclude,
    order: [['id', 'ASC']]
  });
  return res.status(200).json(entries);
});

router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) {
    return;
  }

  const entry = await Watchlist.findByPk(id, { include: animeInclude });
  if (!entry) {
    return res.status(404).json({ error: 'Watchlist entry not found.' });
  }
  if (entry.userId !== req.user.id) {
    return res.status(403).json({ error: 'You may only access your own watchlist.' });
  }

  return res.status(200).json(entry);
});

router.post('/', async (req, res) => {
  const fields = readBodyFields(req, res, watchlistFields, ['animeId'], watchlistFieldTypes);
  if (!fields) {
    return;
  }

  const animeId = parseId(fields.animeId, res);
  if (animeId === null) {
    return;
  }

  const anime = await Anime.findByPk(animeId);
  if (!anime) {
    return res.status(404).json({ error: 'Anime not found.' });
  }

  if (fields.currentEpisode !== undefined
    && (typeof fields.currentEpisode !== 'number' || !Number.isInteger(fields.currentEpisode))) {
    return res.status(400).json({ error: 'Current episode must be an integer.' });
  }

  const existingEntry = await Watchlist.findOne({
    where: { userId: req.user.id, animeId }
  });
  if (existingEntry) {
    return res.status(409).json({ error: 'Anime is already in your watchlist.' });
  }

  if (fields.currentEpisode !== undefined && fields.currentEpisode > anime.episodeCount) {
    return res.status(400).json({ error: 'Current episode cannot exceed the anime episode count.' });
  }

  const entry = await Watchlist.create({
    ...fields,
    userId: req.user.id,
    animeId
  });
  const createdEntry = await Watchlist.findByPk(entry.id, { include: animeInclude });
  return res.status(201).json(createdEntry);
});

router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) {
    return;
  }

  const fields = readBodyFields(req, res, editableWatchlistFields, [], watchlistFieldTypes);
  if (!fields) {
    return;
  }

  const entry = await Watchlist.findByPk(id, { include: animeInclude });
  if (!entry) {
    return res.status(404).json({ error: 'Watchlist entry not found.' });
  }
  if (entry.userId !== req.user.id) {
    return res.status(403).json({ error: 'You may only update your own watchlist.' });
  }

  const currentEpisode = fields.currentEpisode === undefined
    ? entry.currentEpisode
    : fields.currentEpisode;
  if (typeof currentEpisode !== 'number' || !Number.isInteger(currentEpisode)) {
    return res.status(400).json({ error: 'Current episode must be an integer.' });
  }
  if (currentEpisode > entry.anime.episodeCount) {
    return res.status(400).json({ error: 'Current episode cannot exceed the anime episode count.' });
  }

  await entry.update(fields);
  return res.status(200).json(entry);
});

router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id, res);
  if (id === null) {
    return;
  }

  const entry = await Watchlist.findByPk(id);
  if (!entry) {
    return res.status(404).json({ error: 'Watchlist entry not found.' });
  }
  if (entry.userId !== req.user.id) {
    return res.status(403).json({ error: 'You may only delete your own watchlist entries.' });
  }

  await entry.destroy();
  return res.status(204).end();
});

module.exports = router;
