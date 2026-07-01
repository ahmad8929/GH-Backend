const { AdminRole, AdminStaff } = require('../../models/index');

const getRoles = async (req, res) => {
  try {
    const roles = await AdminRole.findAll({ include: [{ model: AdminStaff, as: 'staffMembers', attributes: ['id'] }] });
    res.json({ success: true, data: roles });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createRole = async (req, res) => {
  const { name, description, permissions } = req.body;
  if (!name) return res.status(400).json({ success: false, message: 'name is required' });
  try {
    const role = await AdminRole.create({ name, description, permissions: permissions || [] });
    res.status(201).json({ success: true, message: 'Role created', data: role });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateRole = async (req, res) => {
  try {
    const role = await AdminRole.findByPk(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    await role.update(req.body);
    res.json({ success: true, message: 'Role updated', data: role });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteRole = async (req, res) => {
  try {
    const role = await AdminRole.findByPk(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: 'Role not found' });
    const inUse = await AdminStaff.count({ where: { roleId: req.params.id } });
    if (inUse > 0) return res.status(400).json({ success: false, message: 'Role is in use by staff members' });
    await role.destroy();
    res.json({ success: true, message: 'Role deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getAllPermissions = (req, res) => {
  res.json({ success: true, data: AdminRole.ALL_PERMISSIONS });
};

module.exports = { getRoles, createRole, updateRole, deleteRole, getAllPermissions };
