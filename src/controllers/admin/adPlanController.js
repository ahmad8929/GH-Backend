const { AdPlan, AdSubscription, User, Banner } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getPlans = async (req, res) => {
  try {
    const plans = await AdPlan.findAll({ order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']] });
    res.json({ success: true, data: plans });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createPlan = async (req, res) => {
  try {
    const plan = await AdPlan.create(req.body);
    res.status(201).json({ success: true, message: 'Plan created', data: plan });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updatePlan = async (req, res) => {
  try {
    const plan = await AdPlan.findByPk(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    await plan.update(req.body);
    res.json({ success: true, message: 'Plan updated', data: plan });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const togglePlan = async (req, res) => {
  try {
    const plan = await AdPlan.findByPk(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    await plan.update({ isActive: !plan.isActive });
    res.json({ success: true, message: `Plan ${plan.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const deletePlan = async (req, res) => {
  try {
    const plan = await AdPlan.findByPk(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    const inUse = await AdSubscription.count({ where: { planId: req.params.id } });
    if (inUse > 0) return res.status(400).json({ success: false, message: 'Plan has subscriptions — deactivate it instead of deleting' });
    await plan.destroy();
    res.json({ success: true, message: 'Plan deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getPlanSubscriptions = async (req, res) => {
  try {
    const plan = await AdPlan.findByPk(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });
    const subscriptions = await AdSubscription.findAll({
      where: { planId: req.params.id },
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: subscriptions });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /admin/ad-subscriptions — all subscriptions across all plans, for the "who has an active plan" overview
const getAllSubscriptions = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { status } = req.query;
    const where = {};
    if (status) where.status = status;
    const { count, rows } = await AdSubscription.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'email', 'phone'] },
        { model: AdPlan, as: 'plan', attributes: ['id', 'name', 'price', 'durationDays'] },
        { model: Banner, as: 'ad', attributes: ['id', 'title', 'status'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getPlans, createPlan, updatePlan, togglePlan, deletePlan, getPlanSubscriptions, getAllSubscriptions };
