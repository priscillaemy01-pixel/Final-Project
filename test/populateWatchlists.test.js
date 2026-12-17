const assert = require('node:assert/strict');
const { Sequelize } = require('sequelize');
const { initializeModels } = require('../database/models');
const populateWatchlists = require('../database/populateWatchlists');

test('adds five watchlist anime per user and does not duplicate them on rerun', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
  const models = { sequelize, ...initializeModels(sequelize) };

  try {
    await sequelize.sync();
    await models.User.bulkCreate([
      { username: 'watcher_one', email: 'one@example.com', passwordHash: 'hash-one' },
      { username: 'watcher_two', email: 'two@example.com', passwordHash: 'hash-two' }
    ]);
    await models.Anime.bulkCreate(Array.from({ length: 6 }, (_, index) => ({
      title: `Anime ${index + 1}`,
      genre: 'Adventure',
      episodeCount: 12,
      description: `Catalog entry ${index + 1}.`,
      ageSuitability: 'ALL_AGES'
    })));

    assert.deepEqual(await populateWatchlists(models), {
      users: 2,
      anime: 5,
      created: 10,
      ratingsAssigned: 0
    });
    const firstRatings = await models.Watchlist.findAll({
      attributes: ['personalRating'],
      raw: true
    });
    assert.ok(firstRatings.every(({ personalRating }) => (
      Number.isInteger(personalRating) && personalRating >= 1 && personalRating <= 10
    )));

    assert.deepEqual(await populateWatchlists(models), {
      users: 2,
      anime: 5,
      created: 0,
      ratingsAssigned: 0
    });
    assert.equal(await models.Watchlist.count(), 10);
    assert.equal(await models.Watchlist.count({ where: { status: 'CURRENTLY_WATCHING' } }), 10);
    assert.equal(await models.Watchlist.count({ where: { currentEpisode: 1 } }), 10);

    const unratedEntry = await models.Watchlist.findOne();
    await unratedEntry.update({ personalRating: null });
    assert.deepEqual(await populateWatchlists(models), {
      users: 2,
      anime: 5,
      created: 0,
      ratingsAssigned: 1
    });
    const reratedEntry = await models.Watchlist.findByPk(unratedEntry.id);
    assert.ok(reratedEntry.personalRating >= 1 && reratedEntry.personalRating <= 10);
  } finally {
    await sequelize.close();
  }
});
