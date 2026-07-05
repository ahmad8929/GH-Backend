const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// A user's request to SELL (wants money) or DONATE (wants nothing) a used item to us.
// We pick it up, inspect it, then list it as our own first-party inventory.
// The submitting user is NEVER exposed as a seller — the company is the only seller.
const SellbackRequest = sequelize.define('SellbackRequest', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  userId: { type: DataTypes.UUID, allowNull: false },
  kind: { type: DataTypes.ENUM('sell', 'donate'), allowNull: false },

  // Item details
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: true },
  condition: { type: DataTypes.ENUM('new', 'like_new', 'good', 'fair', 'poor'), defaultValue: 'good' },
  categoryId: { type: DataTypes.UUID, allowNull: true },
  images: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
  expectedPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true }, // what the user hopes for (sell only)

  // Pickup details
  contactName: { type: DataTypes.STRING, allowNull: true },
  contactPhone: { type: DataTypes.STRING, allowNull: true },
  pickupAddress: { type: DataTypes.STRING, allowNull: true },
  city: { type: DataTypes.STRING, allowNull: true },
  pincode: { type: DataTypes.STRING, allowNull: true },

  // Intake pipeline
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'pickup_scheduled', 'collected', 'listed', 'completed', 'rejected', 'cancelled'),
    defaultValue: 'pending',
  },
  pickupScheduledAt: { type: DataTypes.DATE, allowNull: true },
  collectedAt: { type: DataTypes.DATE, allowNull: true },

  // Payout (sell only)
  agreedPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true }, // what we agree to pay after inspection
  payoutStatus: { type: DataTypes.ENUM('not_applicable', 'pending', 'paid'), defaultValue: 'not_applicable' },

  // Result + notes
  resultListingId: { type: DataTypes.UUID, allowNull: true }, // the first-party Listing we created
  adminNote: { type: DataTypes.TEXT, allowNull: true },
  rejectionReason: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'sellback_requests',
  timestamps: true,
});

module.exports = SellbackRequest;
