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

  // Corporate/bulk catalog. Bulk listings are restockable first-party
  // products: they are never marked `sold` at checkout, sell in multiples of
  // nothing but at least `moq` units, and may price by quantity tier.
  isBulk: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  moq: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 }, // min order qty
  stock: { type: DataTypes.INTEGER, allowNull: true }, // null = untracked
  // [{ minQty: 100, unitPrice: "4.50" }, ...] — sorted ascending by minQty;
  // the highest tier whose minQty <= quantity wins. Falls back to `price`.
  priceTiers: { type: DataTypes.JSONB, allowNull: true },
  viewCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  rejectionReason: { type: DataTypes.STRING, allowNull: true },
  adminNote: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'listings',
  timestamps: true,
});

module.exports = Listing;
