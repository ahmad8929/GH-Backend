const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Coupon = sequelize.define('Coupon', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  code: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.STRING, allowNull: true },
  type: { type: DataTypes.ENUM('percentage', 'flat'), defaultValue: 'percentage' },
  value: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  minOrderAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  maxDiscount: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  maxUses: { type: DataTypes.INTEGER, allowNull: true },
  usedCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  perUserLimit: { type: DataTypes.INTEGER, defaultValue: 1 },
  startsAt: { type: DataTypes.DATE, allowNull: true },
  expiresAt: { type: DataTypes.DATE, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  applicableTo: {
    type: DataTypes.ENUM('all', 'sale', 'exchange', 'donate'),
    defaultValue: 'all',
  },
  createdBy: { type: DataTypes.UUID, allowNull: true },
}, {
  tableName: 'coupons',
  timestamps: true,
});

module.exports = Coupon;
