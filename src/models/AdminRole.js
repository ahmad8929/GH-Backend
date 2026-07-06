const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// All possible permission keys
const ALL_PERMISSIONS = [
  'dashboard.view',
  'users.view', 'users.edit', 'users.ban',
  'schools.view', 'schools.manage',
  'categories.view', 'categories.manage',
  'listings.view', 'listings.create', 'listings.approve', 'listings.delete', 'listings.feature',
  'orders.view', 'orders.manage',
  'coupons.view', 'coupons.manage',
  'reports.view', 'reports.manage',
  'banners.view', 'banners.manage',
  'announcements.view', 'announcements.manage',
  'donations.view', 'donations.manage',
  'sellback.view', 'sellback.manage',
  'adplans.view', 'adplans.manage',
  'themes.view', 'themes.manage',
  'blogs.view', 'blogs.manage',
  'notebooks.view', 'notebooks.manage',
  'delivery.view', 'delivery.manage',
  'notifications.send',
  'analytics.view',
  'settings.manage',
  'roles.manage',
];

const AdminRole = sequelize.define('AdminRole', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false, unique: true },
  description: { type: DataTypes.STRING, allowNull: true },
  permissions: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'admin_roles',
  timestamps: true,
});

AdminRole.ALL_PERMISSIONS = ALL_PERMISSIONS;

module.exports = AdminRole;
