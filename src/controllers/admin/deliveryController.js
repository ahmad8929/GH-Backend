const { Op } = require('sequelize');
const { DeliveryAgent, User, Order } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getAgents = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, isAvailable, isVerified, city } = req.query;
    const userWhere = {};
    if (search) userWhere[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { phone: { [Op.iLike]: `%${search}%` } }];
    const agentWhere = {};
    if (isAvailable !== undefined) agentWhere.isAvailable = isAvailable === 'true';
    if (isVerified !== undefined) agentWhere.isVerified = isVerified === 'true';
    if (city) agentWhere.city = city;

    const { count, rows } = await DeliveryAgent.findAndCountAll({
      where: agentWhere, limit, offset,
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'], where: userWhere }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const verifyAgent = async (req, res) => {
  try {
    const agent = await DeliveryAgent.findByPk(req.params.id);
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found' });
    await agent.update({ isVerified: true });
    res.json({ success: true, message: 'Agent verified' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const toggleAgent = async (req, res) => {
  try {
    const agent = await DeliveryAgent.findByPk(req.params.id);
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found' });
    await agent.update({ isActive: !agent.isActive });
    res.json({ success: true, message: `Agent ${agent.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getAgents, verifyAgent, toggleAgent };
