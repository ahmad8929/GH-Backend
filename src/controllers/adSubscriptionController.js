const { Sequelize } = require('sequelize');
const { AdPlan, AdSubscription, Banner } = require('../models/index');

const DUPLICATE_PLAN_MESSAGE = "You've already purchased this plan — choose a different plan to run another ad.";

// POST /api/ad-subscriptions — this endpoint IS the "payment succeeded" call,
// invoked by the website's checkout page only after the user confirms
// (simulated payment, no real gateway). The subscription activates immediately.
// Each plan tier may only be purchased once per user (checked below).
const createSubscription = async (req, res) => {
  const { planId } = req.body;
  if (!planId) return res.status(400).json({ success: false, message: 'planId is required' });
  try {
    const plan = await AdPlan.findOne({ where: { id: planId, isActive: true } });
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found or inactive' });

    const already = await AdSubscription.findOne({ where: { userId: req.user.id, planId } });
    if (already) {
      return res.status(400).json({ success: false, message: DUPLICATE_PLAN_MESSAGE });
    }

    const startsAt = new Date();
    const endsAt = new Date(startsAt.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
    const subscription = await AdSubscription.create({
      userId: req.user.id, planId, status: 'active',
      amountPaid: plan.price, startsAt, endsAt,
    });
    res.status(201).json({ success: true, message: 'Payment confirmed — your plan is active', data: { id: subscription.id } });
  } catch (err) {
    // Belt-and-suspenders: the unique(userId, planId) DB constraint catches the
    // race where two near-simultaneous requests both pass the check above.
    if (err instanceof Sequelize.UniqueConstraintError) {
      return res.status(400).json({ success: false, message: DUPLICATE_PLAN_MESSAGE });
    }
    res.status(400).json({ success: false, message: err.message });
  }
};

// GET /api/ad-subscriptions/mine — so the website can tell (even after a page
// refresh) whether the user has a paid slot that still needs a creative.
const getMySubscriptions = async (req, res) => {
  try {
    const subscriptions = await AdSubscription.findAll({
      where: { userId: req.user.id },
      include: [
        { model: AdPlan, as: 'plan', attributes: ['id', 'name', 'price', 'durationDays'] },
        { model: Banner, as: 'ad', attributes: ['id', 'title', 'businessName', 'description', 'image', 'link', 'position', 'contactPhone', 'contactEmail', 'status', 'rejectionReason', 'createdAt'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: subscriptions });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { createSubscription, getMySubscriptions };
