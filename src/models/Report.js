const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Report = sequelize.define('Report', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  reporterId: { type: DataTypes.UUID, allowNull: false },
  listingId: { type: DataTypes.UUID, allowNull: true },
  reportedUserId: { type: DataTypes.UUID, allowNull: true },
  reason: {
    type: DataTypes.ENUM(
      'spam', 'inappropriate', 'fake', 'wrong_category',
      'price_fraud', 'duplicate', 'other'
    ),
    allowNull: false,
  },
  description: { type: DataTypes.TEXT, allowNull: true },
  status: {
    type: DataTypes.ENUM('open', 'under_review', 'resolved', 'dismissed'),
    defaultValue: 'open',
  },
  resolvedBy: { type: DataTypes.UUID, allowNull: true },
  resolution: { type: DataTypes.TEXT, allowNull: true },
  resolvedAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'reports',
  timestamps: true,
});

module.exports = Report;
