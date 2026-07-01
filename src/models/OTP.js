const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const OTP = sequelize.define('OTP', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  email: { type: DataTypes.STRING, allowNull: false },
  code: { type: DataTypes.STRING(6), allowNull: false },
  type: {
    type: DataTypes.ENUM('email_verify', 'forgot_password', 'phone_verify'),
    defaultValue: 'forgot_password',
  },
  expiresAt: { type: DataTypes.DATE, allowNull: false },
  usedAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'otps',
  timestamps: true,
});

module.exports = OTP;
