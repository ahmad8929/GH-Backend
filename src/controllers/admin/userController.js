const { Op } = require('sequelize');
const { User, Listing, Order } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getUsers = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, userType, isBanned, isActive } = req.query;
    const where = {};
    if (search) where[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { email: { [Op.iLike]: `%${search}%` } }, { phone: { [Op.iLike]: `%${search}%` } }];
    if (userType) where.userType = userType;
    if (isBanned !== undefined) where.isBanned = isBanned === 'true';
    if (isActive !== undefined) where.isActive = isActive === 'true';
    // Don't return admin accounts to non-super-admin
    if (!req.isSuperAdmin) where.userType = { [Op.notIn]: ['super_admin', 'admin_staff'] };

    const { count, rows } = await User.findAndCountAll({
      where, limit, offset,
      attributes: { exclude: ['password', 'refreshToken'] },
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, { attributes: { exclude: ['password', 'refreshToken'] } });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const [listingCount, orderCount] = await Promise.all([
      Listing.count({ where: { sellerId: user.id } }),
      Order.count({ where: { [Op.or]: [{ buyerId: user.id }, { sellerId: user.id }] } }),
    ]);
    res.json({ success: true, data: { ...user.toJSON(), listingCount, orderCount } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const banUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (['super_admin', 'admin_staff'].includes(user.userType) && !req.isSuperAdmin) {
      return res.status(403).json({ success: false, message: 'Cannot ban admin users' });
    }
    await user.update({ isBanned: true, banReason: req.body.reason || 'Violated platform terms', refreshToken: null });
    res.json({ success: true, message: 'User banned' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const unbanUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await user.update({ isBanned: false, banReason: null });
    res.json({ success: true, message: 'User unbanned' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getUsers, getUserById, banUser, unbanUser };
