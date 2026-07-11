const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// A made-to-order custom notebook designed in the app's 3D builder.
// Not an OrderItem (those require a listing) — this is its own intake, like
// SellbackRequest: submitted, reviewed, produced, shipped by the company.
const CustomNotebookOrder = sequelize.define('CustomNotebookOrder', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },

  // Design specs
  templateId: { type: DataTypes.UUID, allowNull: true },
  coverColor: { type: DataTypes.STRING, allowNull: true }, // "#rrggbb"
  ruling: { type: DataTypes.ENUM('ruled', 'plain', 'grid', 'dotted'), defaultValue: 'ruled' },
  binding: { type: DataTypes.ENUM('spiral', 'stitched', 'hardbound'), defaultValue: 'spiral' },
  pages: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 120 },
  nameOnCover: { type: DataTypes.STRING, allowNull: true },

  // Cover design: photo layer transforms (normalized x/y/scale/rotation, in
  // z-order) + the uploaded source photos + the flattened preview render.
  designLayers: { type: DataTypes.JSONB, allowNull: true },
  photos: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  previewImage: { type: DataTypes.STRING, allowNull: true },

  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },

  // Delivery
  contactName: { type: DataTypes.STRING, allowNull: true },
  contactPhone: { type: DataTypes.STRING, allowNull: false },
  address: { type: DataTypes.STRING, allowNull: false },
  city: { type: DataTypes.STRING, allowNull: false },
  pincode: { type: DataTypes.STRING, allowNull: true },

  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'in_production', 'shipped', 'delivered', 'cancelled'),
    defaultValue: 'pending',
  },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'custom_notebook_orders',
  timestamps: true,
});

module.exports = CustomNotebookOrder;
