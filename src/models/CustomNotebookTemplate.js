const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CustomNotebookTemplate = sequelize.define('CustomNotebookTemplate', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  basePrice: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 149 },
  cover: { type: DataTypes.STRING, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'custom_notebook_templates',
  timestamps: true,
});

module.exports = CustomNotebookTemplate;
