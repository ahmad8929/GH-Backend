const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const OrderItem = sequelize.define('OrderItem', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  orderId: { type: DataTypes.UUID, allowNull: false },
  listingId: { type: DataTypes.UUID, allowNull: false },
  sellerId: { type: DataTypes.UUID, allowNull: false },
  // `price` is the UNIT price; `finalAmount` is the line total after discount
  // (price × quantity − discountAmount). quantity is 1 for used single items.
  quantity: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discountAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  finalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  status: {
    type: DataTypes.ENUM(
      'pending', 'confirmed', 'packed', 'assigned',
      'in_transit', 'delivered', 'cancelled', 'returned'
    ),
    defaultValue: 'pending',
  },
  deliveryAgentId: { type: DataTypes.UUID, allowNull: true },
  cancelledAt: { type: DataTypes.DATE, allowNull: true },
  cancelReason: { type: DataTypes.STRING, allowNull: true },
  deliveredAt: { type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'order_items',
  timestamps: true,
});

module.exports = OrderItem;
