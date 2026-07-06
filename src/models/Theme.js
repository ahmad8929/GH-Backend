const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const HEX_COLOR = { is: /^#([0-9A-Fa-f]{3}){1,2}$/ };

const color = (defaultValue) => ({
  type: DataTypes.STRING,
  allowNull: false,
  defaultValue,
  validate: HEX_COLOR,
});

const Theme = sequelize.define('Theme', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false, unique: true },
  primaryColor: color('#1e56a0'),
  secondaryColor: color('#2f74c0'),
  backgroundColor: color('#f6f6f6'),
  textColor: color('#5c6f88'),
  headingColor: color('#163172'),
  buttonBackground: color('#1e56a0'),
  buttonText: color('#ffffff'),
  borderColor: color('#d6e4f0'),
  navbarColor: color('#f6f6f6'),
  footerColor: color('#163172'),
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'themes',
  timestamps: true,
});

module.exports = Theme;
