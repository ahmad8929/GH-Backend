const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, AdminStaff, AdminRole } = require('../../models/index');

const signAccess = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '8h' });
const signRefresh = (id) => jwt.sign({ id }, (process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh'), { expiresIn: '30d' });

// POST /api/admin/auth/login
const adminLogin = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'email and password are required' });

  try {
    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (!['super_admin', 'admin_staff'].includes(user.userType)) {
      return res.status(403).json({ success: false, message: 'Not authorized as admin' });
    }
    if (user.isBanned || !user.isActive) {
      return res.status(403).json({ success: false, message: 'Account deactivated' });
    }

    let permissions = [];
    let roleName = 'Super Admin';
    if (user.userType === 'admin_staff') {
      const staff = await AdminStaff.findOne({
        where: { userId: user.id, isActive: true },
        include: [{ model: AdminRole, as: 'role' }],
      });
      if (!staff) return res.status(403).json({ success: false, message: 'No admin role assigned' });
      permissions = staff.role?.permissions || [];
      roleName = staff.role?.name || 'Admin';
    } else {
      permissions = AdminRole.ALL_PERMISSIONS;
    }

    const accessToken = signAccess(user.id);
    const refreshToken = signRefresh(user.id);
    await user.update({ refreshToken, lastLoginAt: new Date() });

    res.json({
      success: true,
      message: 'Admin login successful',
      accessToken,
      refreshToken,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        userType: user.userType,
        avatar: user.avatar,
        roleName,
        permissions,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/admin/auth/me
const adminMe = async (req, res) => {
  let permissions = req.adminPermissions || [];
  let roleName = req.isSuperAdmin ? 'Super Admin' : (req.adminRole?.name || 'Admin');
  res.json({
    success: true,
    data: {
      ...req.user.toJSON(),
      roleName,
      permissions,
      isSuperAdmin: !!req.isSuperAdmin,
    },
  });
};

module.exports = { adminLogin, adminMe };
