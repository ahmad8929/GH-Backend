const { Op } = require('sequelize');
const { User, Listing, Order, OrderItem, AdminStaff, AdminRole } = require('../../models/index');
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
      include: [{
        model: AdminStaff, as: 'adminStaff', required: false, where: { isActive: true },
        include: [{ model: AdminRole, as: 'role', attributes: ['id', 'name'] }],
      }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, { attributes: { exclude: ['password', 'refreshToken'] } });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const [listingCount, purchaseCount, saleCount] = await Promise.all([
      Listing.count({ where: { sellerId: user.id } }),
      Order.count({ where: { buyerId: user.id } }),
      OrderItem.count({ where: { sellerId: user.id } }),
    ]);
    res.json({ success: true, data: { ...user.toJSON(), listingCount, purchaseCount, saleCount } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const assignRole = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.userType === 'super_admin') {
      return res.status(400).json({ success: false, message: 'Cannot assign a role to a super admin' });
    }
    const { roleId } = req.body;
    if (!roleId) return res.status(400).json({ success: false, message: 'roleId is required' });
    const role = await AdminRole.findOne({ where: { id: roleId, isActive: true } });
    if (!role) return res.status(404).json({ success: false, message: 'Role not found or inactive' });

    const [staff] = await AdminStaff.upsert(
      { userId: user.id, roleId, grantedBy: req.user.id, isActive: true },
      { returning: true }
    );
    await user.update({ userType: 'admin_staff' });

    res.json({ success: true, message: `Role '${role.name}' assigned`, data: staff });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const revokeRole = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await AdminStaff.update({ isActive: false }, { where: { userId: user.id } });
    await user.update({ userType: 'student' });
    res.json({ success: true, message: 'Role revoked' });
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

module.exports = { getUsers, getUserById, assignRole, revokeRole, banUser, unbanUser };
