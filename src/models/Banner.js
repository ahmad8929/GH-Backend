const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Banner = sequelize.define('Banner', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  image: { type: DataTypes.STRING, allowNull: false },
  link: { type: DataTypes.STRING, allowNull: true },
  position: {
    // Shared across the Website and the mobile app — one ad assigned to
    // e.g. 'cart' is served on both. 'sidebar' is Website-only (the app has
    // no sidebar concept).
    type: DataTypes.ENUM(
      'home_top', 'home_mid', 'category', 'sidebar',
      'listing_detail', 'cart', 'order_success', 'account',
    ),
    defaultValue: 'home_top',
  },
  targetRole: { type: DataTypes.STRING, defaultValue: 'all' },
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  startsAt: { type: DataTypes.DATE, allowNull: true },
  endsAt: { type: DataTypes.DATE, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  impressions: { type: DataTypes.INTEGER, defaultValue: 0 },
  clicks: { type: DataTypes.INTEGER, defaultValue: 0 },
  createdBy: { type: DataTypes.UUID, allowNull: true },
  // Advertiser-submitted ads (vs admin-created platform banners, which leave these null)
  userId: { type: DataTypes.UUID, allowNull: true },
  subscriptionId: { type: DataTypes.UUID, allowNull: true },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    defaultValue: 'approved',
  },
  rejectionReason: { type: DataTypes.STRING, allowNull: true },
  businessName: { type: DataTypes.STRING, allowNull: true },
  description: { type: DataTypes.TEXT, allowNull: true },
  contactPhone: { type: DataTypes.STRING, allowNull: true },
  contactEmail: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'banners',
  timestamps: true,
});

module.exports = Banner;
