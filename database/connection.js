require('dotenv').config();

const path = require('node:path');
const { Sequelize } = require('sequelize');

const storage = process.env.DB_STORAGE === ':memory:'
  ? ':memory:'
  : process.env.DB_STORAGE
    ? path.resolve(process.cwd(), process.env.DB_STORAGE)
    : path.join(__dirname, 'anime-watchlist.sqlite');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage,
  logging: false
});

module.exports = sequelize;
