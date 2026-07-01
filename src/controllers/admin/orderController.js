const { Op } = require('sequelize');
const { Order, User, Listing, Coupon, DeliveryAgent } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getOrders = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, status, paymentStatus } = req.query;
    const where = {};
    if (search) where.orderNumber = { [Op.iLike]: `%${search}%` };
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;

    const { count, rows } = await Order.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'buyer', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'seller', attributes: ['id', 'name', 'email'] },
        { model: Listing, as: 'listing', attributes: ['id', 'title', 'images'] },
        { model: DeliveryAgent, as: 'deliveryAgent', include: [{ model: User, as: 'user', attributes: ['id', 'name', 'phone'] }] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const { status, adminNote, paymentStatus } = req.body;
    const updates = {};
    if (status) updates.status = status;
    if (adminNote) updates.adminNote = adminNote;
    if (paymentStatus) updates.paymentStatus = paymentStatus;
    if (status === 'delivered') updates.deliveredAt = new Date();
    if (status === 'cancelled') { updates.cancelledAt = new Date(); updates.cancelReason = req.body.cancelReason; }
    await order.update(updates);
    res.json({ success: true, message: 'Order updated', data: order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const assignDeliveryAgent = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    const agent = await DeliveryAgent.findByPk(req.body.deliveryAgentId);
    if (!agent || !agent.isActive) return res.status(400).json({ success: false, message: 'Delivery agent not available' });
    await order.update({ deliveryAgentId: agent.id, status: 'assigned' });
    res.json({ success: true, message: 'Delivery agent assigned', data: order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getOrders, updateOrderStatus, assignDeliveryAgent };
