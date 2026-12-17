function isValidReleaseDate(value) {
  if (value === null || value === undefined) {
    return true;
  }
  if (typeof value !== 'string') {
    return false;
  }
  if (/^\d{4}$/.test(value)) {
    return true;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

module.exports = (sequelize, DataTypes) => sequelize.define(
  'Anime',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [1, 200]
      }
    },
    genre: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    releaseDate: {
      type: DataTypes.STRING(10),
      allowNull: true,
      validate: {
        isValidReleaseDate(value) {
          if (!isValidReleaseDate(value)) {
            throw new Error('Must be a four-digit year or a valid YYYY-MM-DD date.');
          }
        }
      }
    },
    episodeCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isInt: true,
        min: 1
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true
      }
    },
    ageSuitability: {
      type: DataTypes.ENUM('ALL_AGES', '7_PLUS', '10_PLUS', '13_PLUS', '16_PLUS', '18_PLUS'),
      allowNull: false,
      validate: {
        isIn: [['ALL_AGES', '7_PLUS', '10_PLUS', '13_PLUS', '16_PLUS', '18_PLUS']]
      }
    }
  },
  {
    tableName: 'anime',
    underscored: true
  }
);
