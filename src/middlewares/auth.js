const jwt = require('jsonwebtoken');
const { User, AdminStaff, AdminRole } = require('../models/index');

// Attach decoded user to req.user
const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findByPk(decoded.id, { attributes: { exclude: ['password', 'refreshToken'] } });
    if (!req.user) return res.status(401).json({ success: false, message: 'User not found' });
    if (req.user.isBanned) return res.status(403).json({ success: false, message: 'Account suspended' });
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

// Must be super_admin OR admin_staff — attaches req.adminPermissions
const adminOnly = async (req, res, next) => {
  await protect(req, res, async () => {
    if (req.user.userType === 'super_admin') {
      req.isSuperAdmin = true;
      req.adminPermissions = AdminRole.ALL_PERMISSIONS;
      return next();
    }
    if (req.user.userType !== 'admin_staff') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }
    const staff = await AdminStaff.findOne({
      where: { userId: req.user.id, isActive: true },
      include: [{ model: AdminRole, as: 'role' }],
    });
    if (!staff) return res.status(403).json({ success: false, message: 'Admin staff record not found' });
    req.adminPermissions = staff.role?.permissions || [];
    req.adminRole = staff.role;
    next();
  });
};

module.exports = { protect, adminOnly };
