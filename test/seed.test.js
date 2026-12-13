const assert = require('node:assert/strict');
const { Sequelize } = require('sequelize');
const seedDatabase = require('../database/seed');
const { initializeModels } = require('../database/models');

test('seed command data is relational and safe to rerun', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
  const models = { sequelize, ...initializeModels(sequelize) };

  try {
    await seedDatabase(models, 'test-only-password');
    await seedDatabase(models, 'test-only-password');

    assert.equal(await models.User.count(), 2);
    assert.equal(await models.Anime.count(), 3);
    assert.equal(await models.Watchlist.count(), 4);

    const entry = await models.Watchlist.findOne({
      include: [
        { model: models.User, as: 'user' },
        { model: models.Anime, as: 'anime' }
      ]
    });
    assert.ok(entry.user);
    assert.ok(entry.anime);
  } finally {
    await sequelize.close();
  }
});
