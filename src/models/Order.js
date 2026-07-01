const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Order = sequelize.define('Order', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderNumber: { type: DataTypes.STRING, allowNull: false, unique: true },
  buyerId: { type: DataTypes.UUID, allowNull: false },
  sellerId: { type: DataTypes.UUID, allowNull: false },
  listingId: { type: DataTypes.UUID, allowNull: false },
  couponId: { type: DataTypes.UUID, allowNull: true },
  deliveryAgentId: { type: DataTypes.UUID, allowNull: true },
  amount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discountAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  status: {
    type: DataTypes.ENUM(
      'pending', 'confirmed', 'packed', 'assigned',
      'in_transit', 'delivered', 'cancelled', 'returned'
    ),
    defaultValue: 'pending',
  },
  paymentStatus: {
    type: DataTypes.ENUM('unpaid', 'paid', 'refunded'),
    defaultValue: 'unpaid',
  },
  paymentMethod: { type: DataTypes.STRING, allowNull: true },
  deliveryAddress: { type: DataTypes.JSONB, allowNull: true },
  deliveryNote: { type: DataTypes.TEXT, allowNull: true },
  cancelledAt: { type: DataTypes.DATE, allowNull: true },
  cancelReason: { type: DataTypes.STRING, allowNull: true },
  deliveredAt: { type: DataTypes.DATE, allowNull: true },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'orders',
  timestamps: true,
});

module.exports = Order;
