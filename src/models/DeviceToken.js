const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const DeviceToken = sequelize.define('DeviceToken', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  token: { type: DataTypes.TEXT, allowNull: false, unique: true },
  platform: {
    type: DataTypes.ENUM('android', 'ios', 'web'),
    defaultValue: 'android',
  },
  lastSeenAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'device_tokens',
  timestamps: true,
});

module.exports = DeviceToken;
