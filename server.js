require('dotenv').config();

const app = require('./app');
const { sequelize } = require('./database/models');

const port = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await sequelize.authenticate();
  } catch (error) {
    console.error('Database connection failed; the API server was not started.', error);
    process.exitCode = 1;
    await sequelize.close();
    return;
  }

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`Anime Watchlist API listening on port ${port}`);
  });
  server.on('error', (error) => {
    console.error('API server failed to start:', error);
    process.exitCode = 1;
  });
}

startServer().catch((error) => {
  console.error('API startup failed:', error);
  process.exitCode = 1;
});
