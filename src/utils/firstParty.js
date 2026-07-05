const bcrypt = require('bcryptjs');
const { User } = require('../models/index');

// All first-party inventory is owned by a single system "company" account so that
// listings have a valid sellerId WITHOUT ever exposing a real user as the seller.
const FIRST_PARTY_EMAIL = process.env.FIRST_PARTY_SELLER_EMAIL || 'company@gyanhub.com';
const FIRST_PARTY_NAME = 'Gyan Hub';

let cachedId = null;

// Find-or-create the company seller and return its id (cached for the process lifetime).
const getFirstPartySeller = async () => {
  if (cachedId) return cachedId;
  let user = await User.findOne({ where: { email: FIRST_PARTY_EMAIL } });
  if (!user) {
    // Random unknown password — this account is never meant to be logged into.
    const password = await bcrypt.hash(`firstparty_${Date.now()}_${Math.random().toString(36).slice(2)}`, 12);
    user = await User.create({
      name: FIRST_PARTY_NAME,
      email: FIRST_PARTY_EMAIL,
      password,
      userType: 'admin_staff', // no AdminStaff record => cannot actually access the admin panel
      isEmailVerified: true,
      isActive: true,
    });
  }
  cachedId = user.id;
  return cachedId;
};

module.exports = { getFirstPartySeller, FIRST_PARTY_EMAIL, FIRST_PARTY_NAME };
