const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Favorite = sequelize.define('Favorite', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  listingId: { type: DataTypes.UUID, allowNull: false },
}, {
  tableName: 'favorites',
  timestamps: true,
  indexes: [{ unique: true, fields: ['userId', 'listingId'] }],
});

module.exports = Favorite;
