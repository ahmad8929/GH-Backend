const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Banner = sequelize.define('Banner', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  title: { type: DataTypes.STRING, allowNull: false },
  image: { type: DataTypes.STRING, allowNull: false },
  link: { type: DataTypes.STRING, allowNull: true },
  position: {
    type: DataTypes.ENUM('home_top', 'home_mid', 'category', 'sidebar'),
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
}, {
  tableName: 'banners',
  timestamps: true,
});

module.exports = Banner;
