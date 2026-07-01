const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: true },
  title: { type: DataTypes.STRING, allowNull: false },
  body: { type: DataTypes.TEXT, allowNull: false },
  type: {
    type: DataTypes.ENUM(
      'listing_approved', 'listing_rejected', 'order_update',
      'new_message', 'promotion', 'system', 'announcement'
    ),
    defaultValue: 'system',
  },
  targetRole: { type: DataTypes.STRING, allowNull: true },
  data: { type: DataTypes.JSONB, defaultValue: {} },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  readAt: { type: DataTypes.DATE, allowNull: true },
  sentBy: { type: DataTypes.UUID, allowNull: true },
}, {
  tableName: 'notifications',
  timestamps: true,
});

module.exports = Notification;
