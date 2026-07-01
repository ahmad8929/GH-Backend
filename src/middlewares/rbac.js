// requirePermission('listings.approve') → checks req.adminPermissions
const requirePermission = (...perms) => (req, res, next) => {
  if (req.isSuperAdmin) return next();
  const userPerms = req.adminPermissions || [];
  const hasAll = perms.every((p) => userPerms.includes(p));
  if (!hasAll) {
    return res.status(403).json({
      success: false,
      message: `Missing permission: ${perms.join(', ')}`,
    });
  }
  next();
};

module.exports = { requirePermission };
