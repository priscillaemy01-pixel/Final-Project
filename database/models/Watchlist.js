module.exports = (sequelize, DataTypes) => sequelize.define(
  'Watchlist',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    status: {
      type: DataTypes.ENUM('WANT_TO_WATCH', 'CURRENTLY_WATCHING', 'FINISHED'),
      allowNull: false,
      defaultValue: 'WANT_TO_WATCH'
    },
    currentEpisode: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        isInt: true,
        min: 0
      }
    },
    personalRating: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        isInt: true,
        min: 1,
        max: 10
      }
    },
    isFavorite: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      validate: {
        isBoolean(value) {
          if (typeof value !== 'boolean') {
            throw new Error('Favorite status must be a boolean.');
          }
        }
      }
    }
  },
  {
    tableName: 'watchlists',
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'anime_id']
      }
    ]
  }
);
