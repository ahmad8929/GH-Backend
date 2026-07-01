const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Donation = sequelize.define('Donation', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  donorId: { type: DataTypes.UUID, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  condition: {
    type: DataTypes.ENUM('new', 'like_new', 'good', 'fair', 'poor'),
    defaultValue: 'good',
  },
  categoryId: { type: DataTypes.UUID, allowNull: true },
  images: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'claimed', 'distributed', 'rejected'),
    defaultValue: 'pending',
  },
  recipientType: {
    type: DataTypes.ENUM('student', 'ngo', 'school', 'open'),
    defaultValue: 'open',
  },
  recipientId: { type: DataTypes.UUID, allowNull: true },
  claimedBy: { type: DataTypes.UUID, allowNull: true },
  claimedAt: { type: DataTypes.DATE, allowNull: true },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
  city: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'donations',
  timestamps: true,
});

module.exports = Donation;
