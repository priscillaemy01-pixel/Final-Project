const { DataTypes } = require('sequelize');
const sequelize = require('../connection');

function initializeModels(connection) {
  const User = require('./User')(connection, DataTypes);
  const Anime = require('./Anime')(connection, DataTypes);
  const Watchlist = require('./Watchlist')(connection, DataTypes);
  const RevokedToken = require('./RevokedToken')(connection, DataTypes);

  User.hasMany(Watchlist, {
    as: 'watchlistEntries',
    foreignKey: { name: 'userId', allowNull: false },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  });
  Watchlist.belongsTo(User, {
    as: 'user',
    foreignKey: { name: 'userId', allowNull: false },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  });

  Anime.hasMany(Watchlist, {
    as: 'watchlistEntries',
    foreignKey: { name: 'animeId', allowNull: false },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  });
  Watchlist.belongsTo(Anime, {
    as: 'anime',
    foreignKey: { name: 'animeId', allowNull: false },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  });

  return { User, Anime, Watchlist, RevokedToken };
}

module.exports = {
  sequelize,
  ...initializeModels(sequelize),
  initializeModels
};
