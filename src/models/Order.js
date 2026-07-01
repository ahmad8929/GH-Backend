const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Order = sequelize.define('Order', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderNumber: { type: DataTypes.STRING, allowNull: false, unique: true },
  buyerId: { type: DataTypes.UUID, allowNull: false },
  couponId: { type: DataTypes.UUID, allowNull: true },
  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discountAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  paymentStatus: {
    type: DataTypes.ENUM('unpaid', 'paid', 'refunded'),
    defaultValue: 'unpaid',
  },
  paymentMethod: { type: DataTypes.STRING, allowNull: true },
  deliveryAddress: { type: DataTypes.JSONB, allowNull: true },
  deliveryNote: { type: DataTypes.TEXT, allowNull: true },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'orders',
  timestamps: true,
});

module.exports = Order;
