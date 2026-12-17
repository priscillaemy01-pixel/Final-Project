const { randomInt } = require('node:crypto');

async function populateWatchlists(models) {
  const { Anime, User, Watchlist, sequelize } = models;
  await sequelize.authenticate();
  await sequelize.sync();

  const users = await User.findAll({ order: [['id', 'ASC']] });
  if (users.length === 0) {
    throw new Error('No users found. Create or seed users before populating watchlists.');
  }

  const animeRecords = await Anime.findAll({
    limit: 5,
    order: [['id', 'ASC']]
  });
  if (animeRecords.length < 5) {
    throw new Error('At least five anime records are required to populate watchlists.');
  }

  const transaction = await sequelize.transaction();
  let created = 0;
  let ratingsAssigned = 0;

  try {
    for (const user of users) {
      for (const anime of animeRecords) {
        const [entry, wasCreated] = await Watchlist.findOrCreate({
          where: { userId: user.id, animeId: anime.id },
          defaults: {
            userId: user.id,
            animeId: anime.id,
            status: 'CURRENTLY_WATCHING',
            currentEpisode: 1,
            personalRating: randomInt(1, 11),
            isFavorite: false
          },
          transaction
        });

        if (wasCreated) {
          created += 1;
        } else if (entry.personalRating === null) {
          await entry.update({ personalRating: randomInt(1, 11) }, { transaction });
          ratingsAssigned += 1;
        }
      }
    }

    await transaction.commit();
    return {
      users: users.length,
      anime: animeRecords.length,
      created,
      ratingsAssigned
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function runPopulateScript() {
  const { sequelize, Anime, User, Watchlist } = require('./models');

  try {
    const result = await populateWatchlists({ sequelize, Anime, User, Watchlist });
    console.log(
      `Watchlist population complete: ${result.created} entries added and ${result.ratingsAssigned} existing entries rated for ${result.users} users using ${result.anime} anime.`
    );
  } catch (error) {
    console.error('Watchlist population failed:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  runPopulateScript();
}

module.exports = populateWatchlists;
