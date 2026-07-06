const { User, AdPlan, AdSubscription, Banner } = require('../../models/index');

const PLACEMENTS = [
  'home_top', 'home_mid', 'category', 'sidebar',
  'listing_detail', 'cart', 'order_success', 'account',
];

const monthKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const ctr = (clicks, impressions) => (impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0);

// GET /api/admin/analytics/ads — everything needed to decide which plans/placements/
// advertisers to prioritize: revenue, plan performance, placement CTR, the ad review
// funnel, and leaderboards for both ad creatives and advertisers.
const getAdAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [subscriptions, banners] = await Promise.all([
      AdSubscription.findAll({
        include: [
          { model: AdPlan, as: 'plan', attributes: ['id', 'name', 'price', 'durationDays'] },
          { model: User, as: 'user', attributes: ['id', 'name', 'email'] },
        ],
        order: [['createdAt', 'DESC']],
      }),
      Banner.findAll({
        include: [{ model: AdSubscription, as: 'subscription', attributes: ['id', 'planId'] }],
        order: [['createdAt', 'DESC']],
      }),
    ]);

    // ---------------- Revenue ----------------
    const paidSubs = subscriptions.filter((s) => s.amountPaid != null);
    const sum = (list) => list.reduce((total, s) => total + parseFloat(s.amountPaid || 0), 0);
    const totalRevenue = sum(paidSubs);
    const revenueThisMonth = sum(paidSubs.filter((s) => s.createdAt >= startOfMonth));
    const revenueLastMonth = sum(paidSubs.filter((s) => s.createdAt >= startOfLastMonth && s.createdAt < startOfMonth));

    const trendMap = new Map();
    paidSubs
      .filter((s) => s.createdAt >= sixMonthsAgo)
      .forEach((s) => {
        const key = monthKey(s.createdAt);
        trendMap.set(key, (trendMap.get(key) || 0) + parseFloat(s.amountPaid || 0));
      });
    const revenueTrend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = monthKey(d);
      revenueTrend.push({ month: key, revenue: Math.round((trendMap.get(key) || 0) * 100) / 100 });
    }

    // ---------------- Subscriptions ----------------
    const subscriptionStats = {
      total: subscriptions.length,
      pending: subscriptions.filter((s) => s.status === 'pending').length,
      active: subscriptions.filter((s) => s.status === 'active').length,
      cancelled: subscriptions.filter((s) => s.status === 'cancelled').length,
      expired: subscriptions.filter((s) => s.status === 'expired').length,
    };

    // ---------------- Plan performance ----------------
    const plansById = new Map();
    subscriptions.forEach((s) => {
      if (!s.plan) return;
      const key = s.plan.id;
      if (!plansById.has(key)) {
        plansById.set(key, {
          id: s.plan.id, name: s.plan.name, price: parseFloat(s.plan.price), durationDays: s.plan.durationDays,
          subscriptionCount: 0, activeCount: 0, revenue: 0,
        });
      }
      const entry = plansById.get(key);
      entry.subscriptionCount += 1;
      if (s.status === 'active') entry.activeCount += 1;
      entry.revenue += parseFloat(s.amountPaid || 0);
    });
    const plans = [...plansById.values()]
      .map((p) => ({ ...p, revenue: Math.round(p.revenue * 100) / 100 }))
      .sort((a, b) => b.revenue - a.revenue);

    // ---------------- Top advertisers (by spend) ----------------
    const advertisersById = new Map();
    subscriptions.forEach((s) => {
      if (!s.user) return;
      const key = s.user.id;
      if (!advertisersById.has(key)) {
        advertisersById.set(key, { userId: s.user.id, name: s.user.name, email: s.user.email, totalSpend: 0, subscriptionCount: 0 });
      }
      const entry = advertisersById.get(key);
      entry.totalSpend += parseFloat(s.amountPaid || 0);
      entry.subscriptionCount += 1;
    });
    const topAdvertisers = [...advertisersById.values()]
      .map((a) => ({ ...a, totalSpend: Math.round(a.totalSpend * 100) / 100 }))
      .sort((a, b) => b.totalSpend - a.totalSpend)
      .slice(0, 10);

    // ---------------- Placement performance ----------------
    const placements = PLACEMENTS.map((position) => {
      const rows = banners.filter((b) => b.position === position);
      const impressions = rows.reduce((t, b) => t + b.impressions, 0);
      const clicks = rows.reduce((t, b) => t + b.clicks, 0);
      const activeAds = rows.filter((b) => b.isActive && b.status === 'approved').length;
      return { position, impressions, clicks, ctr: ctr(clicks, impressions), activeAds, totalAds: rows.length };
    }).sort((a, b) => b.impressions - a.impressions);

    // ---------------- Advertiser ad funnel + leaderboard ----------------
    const advertiserAds = banners.filter((b) => b.subscriptionId);
    const funnel = {
      submitted: advertiserAds.length,
      pending: advertiserAds.filter((b) => b.status === 'pending').length,
      approved: advertiserAds.filter((b) => b.status === 'approved').length,
      rejected: advertiserAds.filter((b) => b.status === 'rejected').length,
    };
    funnel.rejectionRate = funnel.submitted > 0 ? Number(((funnel.rejected / funnel.submitted) * 100).toFixed(1)) : 0;

    const planNameBySubId = new Map(subscriptions.map((s) => [s.id, s.plan?.name || null]));
    const topAds = [...advertiserAds]
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 10)
      .map((b) => ({
        id: b.id, title: b.title, businessName: b.businessName, position: b.position,
        impressions: b.impressions, clicks: b.clicks, ctr: ctr(b.clicks, b.impressions),
        status: b.status, plan: planNameBySubId.get(b.subscriptionId) || null,
      }));

    res.json({
      success: true,
      data: {
        revenue: { total: Math.round(totalRevenue * 100) / 100, thisMonth: Math.round(revenueThisMonth * 100) / 100, lastMonth: Math.round(revenueLastMonth * 100) / 100, trend: revenueTrend },
        subscriptions: subscriptionStats,
        plans,
        placements,
        funnel,
        topAds,
        topAdvertisers,
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getAdAnalytics };
