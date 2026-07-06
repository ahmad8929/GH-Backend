const { AdPlan } = require('../models/index');

// GET /api/ad-plans
const getPublicPlans = async (req, res) => {
  try {
    const plans = await AdPlan.findAll({
      where: { isActive: true },
      attributes: ['id', 'name', 'price', 'durationDays', 'description'],
      order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']],
    });
    res.json({ success: true, data: plans });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getPublicPlans };
