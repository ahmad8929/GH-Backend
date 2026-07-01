const { CartItem, Listing, User } = require('../models/index');

const cartItemIncludes = [
  {
    model: Listing, as: 'listing',
    include: [{ model: User, as: 'seller', attributes: ['id', 'name', 'avatar'] }],
  },
];

const computeTotals = (items) => ({
  itemCount: items.length,
  subtotal: items.reduce((sum, item) => sum + Number(item.listing?.price || 0), 0),
});

// GET /api/cart
const getCart = async (req, res) => {
  try {
    const items = await CartItem.findAll({ where: { userId: req.user.id }, include: cartItemIncludes, order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: { items, ...computeTotals(items) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/cart
const addToCart = async (req, res) => {
  const { listingId } = req.body;
  if (!listingId) return res.status(400).json({ success: false, message: 'listingId is required' });
  try {
    const listing = await Listing.findByPk(listingId);
    if (!listing || listing.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Listing is not available for purchase' });
    }
    if (listing.sellerId === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot buy your own listing' });
    }

    const existing = await CartItem.findOne({ where: { userId: req.user.id, listingId } });
    if (existing) return res.status(409).json({ success: false, message: 'Listing already in cart' });

    const item = await CartItem.create({ userId: req.user.id, listingId });
    const withListing = await CartItem.findByPk(item.id, { include: cartItemIncludes });
    res.status(201).json({ success: true, message: 'Added to cart', data: withListing });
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

module.exports = { getCart, addToCart, removeCartItem, clearCart };
