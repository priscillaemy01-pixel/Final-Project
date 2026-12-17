module.exports = (sequelize, DataTypes) => sequelize.define(
  'RevokedToken',
  {
    tokenHash: {
      type: DataTypes.STRING(64),
      primaryKey: true,
      allowNull: false
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: false
    }
  },
  {
    tableName: 'revoked_tokens',
    underscored: true,
    timestamps: false
  }
);
