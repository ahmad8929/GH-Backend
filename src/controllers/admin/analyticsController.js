const { sequelize } = require('../../config/database');
const { User, Listing, Order, Donation, Report } = require('../../models/index');
const { Op } = require('sequelize');

const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    const [
      totalUsers, newUsersThisMonth, newUsersLastMonth,
      totalListings, pendingListings, approvedListings,
      totalOrders, ordersThisMonth,
      openReports, totalDonations,
    ] = await Promise.all([
      User.count({ where: { userType: { [Op.notIn]: ['super_admin', 'admin_staff'] } } }),
      User.count({ where: { createdAt: { [Op.gte]: startOfMonth } } }),
      User.count({ where: { createdAt: { [Op.between]: [startOfLastMonth, startOfMonth] } } }),
      Listing.count(),
      Listing.count({ where: { status: 'pending' } }),
      Listing.count({ where: { status: 'approved' } }),
      Order.count(),
      Order.count({ where: { createdAt: { [Op.gte]: startOfMonth } } }),
      Report.count({ where: { status: 'open' } }),
      Donation.count(),
    ]);

    // Revenue (sum of finalAmount for paid orders)
    const revenueResult = await Order.findOne({
      attributes: [[sequelize.fn('SUM', sequelize.col('finalAmount')), 'total']],
      where: { paymentStatus: 'paid' },
      raw: true,
    });
    const totalRevenue = parseFloat(revenueResult?.total || 0);

    // User type breakdown
    const userTypeBreakdown = await User.findAll({
      attributes: ['userType', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      where: { userType: { [Op.notIn]: ['super_admin', 'admin_staff'] } },
      group: ['userType'],
      raw: true,
    });

    // Listing status breakdown
    const listingStatusBreakdown = await Listing.findAll({
      attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    res.json({
      success: true,
      data: {
        users: { total: totalUsers, thisMonth: newUsersThisMonth, lastMonth: newUsersLastMonth },
        listings: { total: totalListings, pending: pendingListings, approved: approvedListings },
        orders: { total: totalOrders, thisMonth: ordersThisMonth },
        revenue: totalRevenue,
        openReports,
        donations: totalDonations,
        userTypeBreakdown,
        listingStatusBreakdown,
      },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getDashboardStats };
