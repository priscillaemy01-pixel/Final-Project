const { sequelize } = require('./models');

async function setupDatabase() {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    console.log('Database tables are ready.');
  } catch (error) {
    console.error('Database setup failed:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

setupDatabase();