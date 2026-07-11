const { Op } = require('sequelize');
const { Coupon, Order } = require('../models/index');

const fail = (message) => {
  const err = new Error(message);
  err.status = 400;
  throw err;
};

const round2 = (n) => Math.round(n * 100) / 100;

// cartItems: array of { listingId, price, listingType } where `price` is the
// LINE total for that listing (unit price × quantity — quantity-aware callers
// pass the multiplied amount; single-unit callers just pass the price).
// Returns { coupon, subtotal, matchingSubtotal, discountAmount, itemBreakdown: Map<listingId, { price, discountAmount, finalAmount }> }
// where breakdown amounts are line-level (finalAmount = line total − line discount).
const validateAndApplyCoupon = async ({ code, cartItems, buyerId, transaction, lockCoupon }) => {
  if (!cartItems.length) fail('Cart is empty');

  const coupon = await Coupon.findOne({
    where: { code: { [Op.iLike]: code } },
    ...(transaction ? { transaction, lock: lockCoupon ? transaction.LOCK.UPDATE : undefined } : {}),
  });
  if (!coupon) fail('Invalid coupon code');
  if (!coupon.isActive) fail('This coupon is no longer active');

  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) fail('This coupon is not active yet');
  if (coupon.expiresAt && now > coupon.expiresAt) fail('This coupon has expired');
  if (coupon.maxUses != null && coupon.usedCount >= coupon.maxUses) fail('This coupon has reached its usage limit');

  if (coupon.perUserLimit != null) {
    const usedByBuyer = await Order.count({ where: { buyerId, couponId: coupon.id }, ...(transaction ? { transaction } : {}) });
    if (usedByBuyer >= coupon.perUserLimit) fail('You have already used this coupon the maximum number of times');
  }

  const subtotal = round2(cartItems.reduce((sum, item) => sum + Number(item.price || 0), 0));
  const matching = coupon.applicableTo === 'all'
    ? cartItems
    : cartItems.filter((item) => item.listingType === coupon.applicableTo);

  if (!matching.length) {
    fail(`This coupon only applies to '${coupon.applicableTo}' items — remove other items from your cart to use it`);
  }

  const matchingSubtotal = round2(matching.reduce((sum, item) => sum + Number(item.price || 0), 0));
  if (matchingSubtotal < Number(coupon.minOrderAmount || 0)) {
    fail(`A minimum order amount of ${coupon.minOrderAmount} in eligible items is required for this coupon`);
  }

  let discountAmount = coupon.type === 'percentage'
    ? matchingSubtotal * (Number(coupon.value) / 100)
    : Number(coupon.value);
  if (coupon.maxDiscount != null) discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
  discountAmount = round2(Math.min(discountAmount, matchingSubtotal));

  const itemBreakdown = new Map();
  let allocated = 0;
  matching.forEach((item, idx) => {
    const isLast = idx === matching.length - 1;
    const price = Number(item.price || 0);
    let itemDiscount = 0;
    if (matchingSubtotal > 0 && discountAmount > 0) {
      itemDiscount = isLast ? round2(discountAmount - allocated) : round2(discountAmount * (price / matchingSubtotal));
      allocated = round2(allocated + itemDiscount);
    }
    itemBreakdown.set(item.listingId, { price, discountAmount: itemDiscount, finalAmount: round2(price - itemDiscount) });
  });
  cartItems.forEach((item) => {
    if (!itemBreakdown.has(item.listingId)) {
      const price = Number(item.price || 0);
      itemBreakdown.set(item.listingId, { price, discountAmount: 0, finalAmount: price });
    }
  });

  return { coupon, subtotal, matchingSubtotal, discountAmount, itemBreakdown };
};

module.exports = { validateAndApplyCoupon };
