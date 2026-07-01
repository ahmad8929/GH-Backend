const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const DeliveryAgent = sequelize.define('DeliveryAgent', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false, unique: true },
  vehicleType: { type: DataTypes.STRING, allowNull: true },
  vehicleNumber: { type: DataTypes.STRING, allowNull: true },
  city: { type: DataTypes.STRING, allowNull: true },
  isAvailable: { type: DataTypes.BOOLEAN, defaultValue: true },
  isVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  rating: { type: DataTypes.DECIMAL(3, 2), defaultValue: 0 },
  totalDeliveries: { type: DataTypes.INTEGER, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'delivery_agents',
  timestamps: true,
});

module.exports = DeliveryAgent;
