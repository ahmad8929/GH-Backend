const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const AdminStaff = sequelize.define('AdminStaff', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false, unique: true },
  roleId: { type: DataTypes.UUID, allowNull: false },
  grantedBy: { type: DataTypes.UUID, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'admin_staff',
  timestamps: true,
});

module.exports = AdminStaff;
