const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AdSubscription = sequelize.define('AdSubscription', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  planId: { type: DataTypes.UUID, allowNull: false },
  status: {
    type: DataTypes.ENUM('pending', 'active', 'cancelled', 'expired'),
    defaultValue: 'pending',
  },
  amountPaid: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  startsAt: { type: DataTypes.DATE, allowNull: true },
  endsAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'ad_subscriptions',
  timestamps: true,
  indexes: [{ unique: true, fields: ['userId', 'planId'] }],
});

module.exports = AdSubscription;
