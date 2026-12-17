const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { Sequelize } = require('sequelize');
const { initializeModels } = require('../database/models');
const { importAnimeCatalog, parseAnimeCsv } = require('../database/importAnimeCatalog');

test('imports the CSV catalog idempotently while retaining repeated titles', async () => {
  const sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false
  });
  const models = { sequelize, ...initializeModels(sequelize) };

  try {
    const csvPath = path.join(__dirname, '..', 'postman', 'anime-catalog.csv');
    const records = parseAnimeCsv(await fs.readFile(csvPath, 'utf8'));

    assert.equal(records.length, 100);
    assert.deepEqual(await importAnimeCatalog(models, records), {
      created: 100,
      updated: 0,
      existing: 0
    });
    await models.Anime.update({ releaseDate: null }, { where: { title: 'Pokémon' } });
    await models.Anime.update(
      { episodeCount: 12 },
      { where: { title: "The Wonderful World of Puss 'n Boots" } }
    );
    assert.deepEqual(await importAnimeCatalog(models, records), {
      created: 0,
      updated: 2,
      existing: 100
    });
    assert.deepEqual(await importAnimeCatalog(models, records), {
      created: 0,
      updated: 0,
      existing: 100
    });
    assert.equal(await models.Anime.count(), 100);
    assert.equal(
      (await models.Anime.findOne({ where: { title: 'Pokémon' } })).releaseDate,
      '1997'
    );
    assert.equal(
      (await models.Anime.findOne({
        where: { title: "The Wonderful World of Puss 'n Boots" }
      })).episodeCount,
      1
    );
    assert.equal(await models.Anime.count({ where: { title: 'Silver Spoon' } }), 2);
    assert.equal(await models.Anime.count({ where: { title: 'The Wonderland' } }), 2);
  } finally {
    await sequelize.close();
  }
});

test('rejects invalid CSV columns and catalog values', () => {
  assert.throws(() => parseAnimeCsv('name,genre,ageSuitability,episodeCount\nSample,Fantasy,7_PLUS,12'));
  assert.throws(() => parseAnimeCsv(
    'title,genre,ageSuitability,episodeCount\nSample,Fantasy,UNKNOWN,12'
  ));
  assert.throws(() => parseAnimeCsv(
    'title,genre,ageSuitability,episodeCount,releaseDate\nSample,Fantasy,7_PLUS,12,2023-02-29'
  ));
});
