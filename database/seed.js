const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { sequelize, User, Anime, Watchlist } = require('./models');

const userRecords = [
  { username: 'alex_watches', email: 'alex@example.com' },
  { username: 'jordan_anime', email: 'jordan@example.com' }
];

const animeRecords = [
  {
    title: 'Moonlit Bento Club',
    genre: 'Slice of Life',
    releaseDate: '2022-04-08',
    episodeCount: 12,
    description: 'Friends discover new recipes while preparing for their school festival.',
    ageSuitability: 'ALL_AGES'
  },
  {
    title: 'Skybound Gardeners',
    genre: 'Adventure',
    releaseDate: '2024-01-12',
    episodeCount: 24,
    description: 'A young crew restores floating gardens across a world of drifting islands.',
    ageSuitability: '10_PLUS'
  },
  {
    title: 'Harbor of Stars',
    genre: 'Drama',
    releaseDate: '2023-10-05',
    episodeCount: 12,
    description: 'A new student joins a seaside astronomy club and helps its members find their direction.',
    ageSuitability: '13_PLUS'
  }
];

const watchlistRecords = [
  {
    userEmail: 'alex@example.com',
    animeTitle: 'Moonlit Bento Club',
    status: 'CURRENTLY_WATCHING',
    currentEpisode: 5,
    personalRating: null,
    isFavorite: true
  },
  {
    userEmail: 'alex@example.com',
    animeTitle: 'Skybound Gardeners',
    status: 'WANT_TO_WATCH',
    currentEpisode: 0,
    personalRating: null,
    isFavorite: false
  },
  {
    userEmail: 'jordan@example.com',
    animeTitle: 'Moonlit Bento Club',
    status: 'FINISHED',
    currentEpisode: 12,
    personalRating: 9,
    isFavorite: true
  },
  {
    userEmail: 'jordan@example.com',
    animeTitle: 'Harbor of Stars',
    status: 'CURRENTLY_WATCHING',
    currentEpisode: 4,
    personalRating: 8,
    isFavorite: false
  }
];

async function seedDatabase(models, configuredPassword) {
  const { User, Anime, Watchlist } = models;
  await models.sequelize.authenticate();
  await models.sequelize.sync();

  const seedPassword = configuredPassword || randomBytes(32).toString('hex');
  const passwordHash = await bcrypt.hash(seedPassword, 12);
  const usersByEmail = new Map();
  const animeByTitle = new Map();

  for (const userRecord of userRecords) {
    const [user] = await User.findOrCreate({
      where: { email: userRecord.email },
      defaults: { ...userRecord, passwordHash }
    });
    usersByEmail.set(user.email, user);
  }

  for (const animeRecord of animeRecords) {
    const [anime] = await Anime.findOrCreate({
      where: { title: animeRecord.title },
      defaults: animeRecord
    });
    animeByTitle.set(anime.title, anime);
  }

  for (const record of watchlistRecords) {
    const user = usersByEmail.get(record.userEmail);
    const anime = animeByTitle.get(record.animeTitle);

    await Watchlist.findOrCreate({
      where: { userId: user.id, animeId: anime.id },
      defaults: {
        userId: user.id,
        animeId: anime.id,
        status: record.status,
        currentEpisode: record.currentEpisode,
        personalRating: record.personalRating,
        isFavorite: record.isFavorite
      }
    });
  }

  return { usersByEmail, animeByTitle };
}

async function runSeedScript() {
  try {
    await seedDatabase({ sequelize, User, Anime, Watchlist }, process.env.SEED_DEMO_PASSWORD);
    console.log('Sample users, anime, and watchlist entries are ready.');
  } catch (error) {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) {
  runSeedScript();
}

module.exports = seedDatabase;
