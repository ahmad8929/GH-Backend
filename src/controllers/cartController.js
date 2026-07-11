const { CartItem, Listing, User } = require('../models/index');
const { round2, lineTotalFor } = require('../utils/pricing');

const cartItemIncludes = [
  {
    model: Listing, as: 'listing',
    include: [{ model: User, as: 'seller', attributes: ['id', 'name', 'avatar'] }],
  },
];

const computeTotals = (items) => ({
  itemCount: items.length,
  subtotal: round2(items.reduce(
    (sum, item) => sum + (item.listing ? lineTotalFor(item.listing, item.quantity) : 0), 0)),
});

// Clamp a requested quantity to the listing's rules. Used items stay at 1;
// bulk items respect moq (floor) and stock (ceiling, when tracked).
const clampQuantity = (listing, requested) => {
  if (!listing.isBulk) return 1;
  let qty = Math.max(Number(requested) || listing.moq || 1, listing.moq || 1);
  if (listing.stock != null) qty = Math.min(qty, listing.stock);
  return qty;
};

// GET /api/cart
const getCart = async (req, res) => {
  try {
    const items = await CartItem.findAll({ where: { userId: req.user.id }, include: cartItemIncludes, order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: { items, ...computeTotals(items) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/cart  { listingId, quantity? }
const addToCart = async (req, res) => {
  const { listingId, quantity } = req.body;
  if (!listingId) return res.status(400).json({ success: false, message: 'listingId is required' });
  try {
    const listing = await Listing.findByPk(listingId);
    if (!listing || listing.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Listing is not available for purchase' });
    }
    if (listing.sellerId === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot buy your own listing' });
    }
    if (listing.isBulk && listing.stock != null && listing.stock < (listing.moq || 1)) {
      return res.status(400).json({ success: false, message: 'This item is out of stock' });
    }

    const existing = await CartItem.findOne({ where: { userId: req.user.id, listingId } });
    if (existing) {
      // Used single items stay unique in the cart; bulk items accumulate.
      if (!listing.isBulk) return res.status(409).json({ success: false, message: 'Listing already in cart' });
      const qty = clampQuantity(listing, existing.quantity + (Number(quantity) || listing.moq || 1));
      await existing.update({ quantity: qty });
      const withListing = await CartItem.findByPk(existing.id, { include: cartItemIncludes });
      return res.json({ success: true, message: 'Quantity updated', data: withListing });
    }

    const item = await CartItem.create({
      userId: req.user.id,
      listingId,
      quantity: clampQuantity(listing, quantity),
    });
    const withListing = await CartItem.findByPk(item.id, { include: cartItemIncludes });
    res.status(201).json({ success: true, message: 'Added to cart', data: withListing });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// PATCH /api/cart/items/:id  { quantity }  (0 removes the line)
const setQuantity = async (req, res) => {
  const requested = Number(req.body.quantity);
  if (!Number.isFinite(requested) || requested < 0) {
    return res.status(400).json({ success: false, message: 'quantity must be a non-negative number' });
  }
  try {
    const item = await CartItem.findOne({
      where: { id: req.params.id, userId: req.user.id },
      include: cartItemIncludes,
    });
    if (!item) return res.status(404).json({ success: false, message: 'Cart item not found' });

    if (requested === 0) {
      await item.destroy();
      return res.json({ success: true, message: 'Removed from cart' });
    }
    if (!item.listing.isBulk && requested !== 1) {
      return res.status(400).json({ success: false, message: 'Only one unit of a pre-owned item can be bought' });
    }
    await item.update({ quantity: clampQuantity(item.listing, requested) });
    const fresh = await CartItem.findByPk(item.id, { include: cartItemIncludes });
    res.json({ success: true, message: 'Quantity updated', data: fresh });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// DELETE /api/cart/items/:id
const removeCartItem = async (req, res) => {
  try {
    const item = await CartItem.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Cart item not found' });
    await item.destroy();
    res.json({ success: true, message: 'Removed from cart' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// DELETE /api/cart
const clearCart = async (req, res) => {
  try {
    await CartItem.destroy({ where: { userId: req.user.id } });
    res.json({ success: true, message: 'Cart cleared' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getCart, addToCart, setQuantity, removeCartItem, clearCart };
