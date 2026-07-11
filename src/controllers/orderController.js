const crypto = require('crypto');
const { sequelize } = require('../config/database');
const { CartItem, Listing, Order, OrderItem, User } = require('../models/index');
const { validateAndApplyCoupon } = require('../utils/coupon');
const { paginate, paginateResponse } = require('../utils/pagination');
const { unitPriceFor } = require('../utils/pricing');

const round2 = (n) => Math.round(n * 100) / 100;
const generateOrderNumber = () => `GH-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

const orderItemIncludes = [
  { model: Listing, as: 'listing', attributes: ['id', 'title', 'images'] },
  { model: User, as: 'seller', attributes: ['id', 'name', 'avatar'] },
];

// POST /api/orders/checkout
const checkout = async (req, res) => {
  const { couponCode, deliveryAddress, deliveryNote, paymentMethod } = req.body;
  const buyerId = req.user.id;
  const t = await sequelize.transaction();
  try {
    const cartItems = await CartItem.findAll({ where: { userId: buyerId }, transaction: t });
    if (!cartItems.length) {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    const listingIds = cartItems.map((ci) => ci.listingId);
    const listings = await Listing.findAll({ where: { id: listingIds }, transaction: t, lock: t.LOCK.UPDATE });
    const listingMap = new Map(listings.map((l) => [l.id, l]));

    const quantityByListing = new Map(cartItems.map((ci) => [ci.listingId, ci.quantity || 1]));

    const invalidListingIds = listingIds.filter((id) => {
      const listing = listingMap.get(id);
      if (!listing || listing.status !== 'approved' || listing.sellerId === buyerId) return true;
      // Bulk items with tracked stock must still cover the requested quantity.
      if (listing.isBulk && listing.stock != null && quantityByListing.get(id) > listing.stock) return true;
      return false;
    });
    if (invalidListingIds.length) {
      await t.rollback();
      return res.status(409).json({
        success: false,
        message: 'Some items in your cart are no longer available',
        invalidListingIds,
      });
    }

    // `price` is the LINE total (unit × qty) so coupon math distributes
    // discounts over what each line actually costs.
    const items = listingIds.map((id) => {
      const listing = listingMap.get(id);
      const quantity = listing.isBulk ? Math.max(quantityByListing.get(id) || 1, listing.moq || 1) : 1;
      const unitPrice = unitPriceFor(listing, quantity);
      return {
        listingId: id,
        quantity,
        unitPrice,
        price: round2(unitPrice * quantity),
        listingType: listing.listingType,
        sellerId: listing.sellerId,
      };
    });
    const subtotal = round2(items.reduce((sum, item) => sum + Number(item.price || 0), 0));

    let discountAmount = 0;
    let couponId = null;
    let itemBreakdown = null;
    if (couponCode) {
      const result = await validateAndApplyCoupon({ code: couponCode, cartItems: items, buyerId, transaction: t, lockCoupon: true });
      discountAmount = result.discountAmount;
      couponId = result.coupon.id;
      itemBreakdown = result.itemBreakdown;
      await result.coupon.increment('usedCount', { transaction: t });
    }
    const finalAmount = round2(subtotal - discountAmount);

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      buyerId, couponId, subtotal, discountAmount, finalAmount,
      paymentStatus: 'unpaid', paymentMethod, deliveryAddress, deliveryNote,
    }, { transaction: t });

    await OrderItem.bulkCreate(items.map((item) => {
      // breakdown.price/finalAmount are line totals; OrderItem.price stays the
      // unit price so line math is reconstructable (finalAmount = unit×qty − disc).
      const breakdown = itemBreakdown?.get(item.listingId) || { discountAmount: 0, finalAmount: item.price };
      return {
        orderId: order.id, listingId: item.listingId, sellerId: item.sellerId,
        quantity: item.quantity, price: item.unitPrice,
        discountAmount: breakdown.discountAmount, finalAmount: breakdown.finalAmount,
        status: 'pending',
      };
    }), { transaction: t });

    // Pre-owned single items are gone once bought; bulk items are restockable
    // catalog products — decrement tracked stock instead of marking sold.
    const soldOutIds = items
      .filter((item) => !listingMap.get(item.listingId).isBulk)
      .map((item) => item.listingId);
    if (soldOutIds.length) {
      await Listing.update({ status: 'sold' }, { where: { id: soldOutIds }, transaction: t });
    }
    for (const item of items) {
      const listing = listingMap.get(item.listingId);
      if (listing.isBulk && listing.stock != null) {
        await listing.decrement('stock', { by: item.quantity, transaction: t });
      }
    }
    await CartItem.destroy({ where: { userId: buyerId }, transaction: t });

    await t.commit();

    const fullOrder = await Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items', include: orderItemIncludes }] });
    res.status(201).json({ success: true, message: 'Order placed', data: fullOrder });
  } catch (err) {
    await t.rollback();
    res.status(err.status || 500).json({ success: false, message: err.message });
  }
};

// GET /api/orders/mine
const getMyOrders = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { count, rows } = await Order.findAndCountAll({
      where: { buyerId: req.user.id }, limit, offset,
      include: [{ model: OrderItem, as: 'items', include: orderItemIncludes }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/orders/sales
const getMySales = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { count, rows } = await OrderItem.findAndCountAll({
      where: { sellerId: req.user.id }, limit, offset,
      include: [
        { model: Listing, as: 'listing', attributes: ['id', 'title', 'images'] },
        {
          model: Order, as: 'order', attributes: ['id', 'orderNumber', 'deliveryAddress', 'deliveryNote', 'createdAt'],
          include: [{ model: User, as: 'buyer', attributes: ['id', 'name', 'phone'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, {
      include: [{ model: OrderItem, as: 'items', include: orderItemIncludes }],
    });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const isBuyer = order.buyerId === req.user.id;
    const isSeller = order.items.some((item) => item.sellerId === req.user.id);
    if (!isBuyer && !isSeller) return res.status(404).json({ success: false, message: 'Order not found' });
    res.json({ success: true, data: order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/orders/items/:id/cancel
const cancelOrderItem = async (req, res) => {
  try {
    const item = await OrderItem.findByPk(req.params.id, { include: [{ model: Order, as: 'order' }] });
    if (!item) return res.status(404).json({ success: false, message: 'Order item not found' });
    if (item.order.buyerId !== req.user.id && item.sellerId !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Order item not found' });
    }
    if (!['pending', 'confirmed', 'packed'].includes(item.status)) {
      return res.status(409).json({ success: false, message: `Cannot cancel an item with status '${item.status}'` });
    }
    await item.update({ status: 'cancelled', cancelledAt: new Date(), cancelReason: req.body.reason || null });
    res.json({ success: true, message: 'Order item cancelled', data: item });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { checkout, getMyOrders, getMySales, getOrderById, cancelOrderItem };
