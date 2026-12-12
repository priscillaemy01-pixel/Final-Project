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
      type: DataTypes.DATEONLY,
      allowNull: true,
      validate: {
        isDate: true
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
