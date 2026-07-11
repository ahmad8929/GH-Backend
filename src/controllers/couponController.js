const { CartItem, Listing } = require('../models/index');
const { validateAndApplyCoupon } = require('../utils/coupon');
const { lineTotalFor } = require('../utils/pricing');

// POST /api/coupons/validate
const validateCoupon = async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ success: false, message: 'code is required' });
  try {
    const cartItems = await CartItem.findAll({
      where: { userId: req.user.id },
      include: [{ model: Listing, as: 'listing', attributes: ['id', 'price', 'listingType', 'isBulk', 'moq', 'priceTiers'] }],
    });
    // `price` is the line total (tier unit price × quantity) so discounts
    // spread over what each line actually costs — mirrors checkout.
    const items = cartItems.map((ci) => ({
      listingId: ci.listingId,
      price: lineTotalFor(ci.listing, ci.quantity || 1),
      listingType: ci.listing.listingType,
    }));

    const { subtotal, discountAmount, itemBreakdown } = await validateAndApplyCoupon({
      code, cartItems: items, buyerId: req.user.id,
    });

    res.json({
      success: true,
      data: {
        code: code.toUpperCase(),
        subtotal,
        discountAmount,
        finalAmount: round2(subtotal - discountAmount),
        items: [...itemBreakdown.entries()].map(([listingId, v]) => ({ listingId, ...v })),
      },
    });
  } catch (err) { res.status(err.status || 500).json({ success: false, message: err.message }); }
};

const round2 = (n) => Math.round(n * 100) / 100;

module.exports = { validateCoupon };
