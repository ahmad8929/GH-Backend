const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Listing = sequelize.define('Listing', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  sellerId: { type: DataTypes.UUID, allowNull: false },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  originalPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
  condition: {
    type: DataTypes.ENUM('new', 'like_new', 'good', 'fair', 'poor'),
    defaultValue: 'good',
  },
  listingType: {
    type: DataTypes.ENUM('sale', 'exchange', 'donate'),
    defaultValue: 'sale',
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'sold', 'archived'),
    defaultValue: 'pending',
  },
  categoryId: { type: DataTypes.UUID, allowNull: true },
  schoolId: { type: DataTypes.UUID, allowNull: true },
  grade: { type: DataTypes.STRING, allowNull: true },
  subject: { type: DataTypes.STRING, allowNull: true },
  images: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  city: { type: DataTypes.STRING, allowNull: true },
  pincode: { type: DataTypes.STRING, allowNull: true },
  isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false },
  featuredUntil: { type: DataTypes.DATE, allowNull: true },
  viewCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  rejectionReason: { type: DataTypes.STRING, allowNull: true },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'listings',
  timestamps: true,
});

module.exports = Listing;
