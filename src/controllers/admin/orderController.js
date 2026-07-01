const { Op } = require('sequelize');
const { Order, OrderItem, User, Listing, Coupon, DeliveryAgent } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getOrders = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, paymentStatus, itemStatus } = req.query;
    const where = {};
    if (search) where.orderNumber = { [Op.iLike]: `%${search}%` };
    if (paymentStatus) where.paymentStatus = paymentStatus;

    const { count, rows } = await Order.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'buyer', attributes: ['id', 'name', 'email'] },
        { model: Coupon, as: 'coupon', attributes: ['id', 'code'] },
        {
          model: OrderItem, as: 'items',
          where: itemStatus ? { status: itemStatus } : undefined,
          required: !!itemStatus,
          include: [
            { model: Listing, as: 'listing', attributes: ['id', 'title', 'images'] },
            { model: User, as: 'seller', attributes: ['id', 'name', 'email'] },
            { model: DeliveryAgent, as: 'deliveryAgent', include: [{ model: User, as: 'user', attributes: ['id', 'name', 'phone'] }] },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const updateOrderItemStatus = async (req, res) => {
  try {
    const item = await OrderItem.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Order item not found' });
    const { status, paymentStatus, adminNote } = req.body;
    const updates = {};
    if (status) updates.status = status;
    if (status === 'delivered') updates.deliveredAt = new Date();
    if (status === 'cancelled') { updates.cancelledAt = new Date(); updates.cancelReason = req.body.cancelReason; }
    await item.update(updates);

    if (paymentStatus || adminNote) {
      const orderUpdates = {};
      if (paymentStatus) orderUpdates.paymentStatus = paymentStatus;
      if (adminNote) orderUpdates.adminNote = adminNote;
      await Order.update(orderUpdates, { where: { id: item.orderId } });
    }
    res.json({ success: true, message: 'Order item updated', data: item });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const assignDeliveryAgent = async (req, res) => {
  try {
    const item = await OrderItem.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Order item not found' });
    const agent = await DeliveryAgent.findByPk(req.body.deliveryAgentId);
    if (!agent || !agent.isActive) return res.status(400).json({ success: false, message: 'Delivery agent not available' });
    await item.update({ deliveryAgentId: agent.id, status: 'assigned' });
    res.json({ success: true, message: 'Delivery agent assigned', data: item });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getOrders, updateOrderItemStatus, assignDeliveryAgent };
