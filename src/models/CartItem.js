const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CartItem = sequelize.define('CartItem', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  listingId: { type: DataTypes.UUID, allowNull: false },
}, {
  tableName: 'cart_items',
  timestamps: true,
  indexes: [{ unique: true, fields: ['userId', 'listingId'] }],
});

module.exports = CartItem;
