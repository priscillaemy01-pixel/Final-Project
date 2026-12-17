const assert = require('node:assert/strict');
const { Sequelize, ValidationError, UniqueConstraintError } = require('sequelize');
const { initializeModels } = require('../database/models');

test('models enforce required fields and field validations', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
  const { User, Anime, Watchlist } = initializeModels(sequelize);

  try {
    await assert.rejects(
      User.build({ username: 'ab', email: 'not-an-email', passwordHash: '' }).validate(),
      ValidationError
    );
    await assert.rejects(
      Anime.build({
        title: 'Example',
        genre: 'Adventure',
        episodeCount: 0,
        description: 'Example description',
        ageSuitability: 'NOT_A_CATEGORY'
      }).validate(),
      ValidationError
    );
    await Anime.build({
      title: 'Year-only Release',
      genre: 'Drama',
      releaseDate: '2024',
      episodeCount: 1,
      description: 'A release date may be represented by its year.',
      ageSuitability: 'ALL_AGES'
    }).validate();
    await assert.rejects(
      Anime.build({
        title: 'Invalid Release Date',
        genre: 'Drama',
        releaseDate: '2024-02-31',
        episodeCount: 1,
        description: 'An invalid calendar date.',
        ageSuitability: 'ALL_AGES'
      }).validate(),
      ValidationError
    );
    await assert.rejects(
      Watchlist.build({ currentEpisode: -1, personalRating: 11 }).validate(),
      ValidationError
    );
  } finally {
    await sequelize.close();
  }
});

test('watchlist entries link users and anime and reject duplicate pairs', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
  const { User, Anime, Watchlist } = initializeModels(sequelize);

  try {
    await sequelize.sync();

    const user = await User.create({
      username: 'animefan',
      email: 'fan@example.com',
      passwordHash: 'hashed-password'
    });
    const anime = await Anime.create({
      title: 'Example Anime',
      genre: 'Adventure',
      episodeCount: 12,
      description: 'An example series.',
      ageSuitability: '13_PLUS'
    });
    const entry = await Watchlist.create({
      userId: user.id,
      animeId: anime.id
    });
    const loadedEntry = await Watchlist.findByPk(entry.id, {
      include: [
        { model: User, as: 'user' },
        { model: Anime, as: 'anime' }
      ]
    });

    assert.equal(loadedEntry.user.id, user.id);
    assert.equal(loadedEntry.anime.id, anime.id);
    await assert.rejects(
      Watchlist.create({ userId: user.id, animeId: anime.id }),
      UniqueConstraintError
    );
  } finally {
    await sequelize.close();
  }
});
