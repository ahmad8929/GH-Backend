const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const User = sequelize.define('User', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  phone: { type: DataTypes.STRING, allowNull: true },
  password: { type: DataTypes.STRING, allowNull: false },
  avatar: { type: DataTypes.STRING, allowNull: true },
  userType: {
    type: DataTypes.ENUM('student', 'parent', 'school', 'tuition', 'admin_staff', 'super_admin'),
    defaultValue: 'student',
  },
  // kept as 'role' alias for compatibility
  role: {
    type: DataTypes.VIRTUAL,
    get() { return this.userType; },
  },
  isEmailVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  isPhoneVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  isBanned: { type: DataTypes.BOOLEAN, defaultValue: false },
  banReason: { type: DataTypes.STRING, allowNull: true },
  lastLoginAt: { type: DataTypes.DATE, allowNull: true },
  refreshToken: { type: DataTypes.TEXT, allowNull: true },
  schoolId: { type: DataTypes.UUID, allowNull: true },
}, {
  tableName: 'users',
  timestamps: true,
});

module.exports = User;
