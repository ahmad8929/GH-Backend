const { Op } = require('sequelize');
const School = require('../../models/School');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getSchools = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, city, board, isVerified, isActive } = req.query;
    const where = {};
    if (search) where[Op.or] = [{ name: { [Op.iLike]: `%${search}%` } }, { city: { [Op.iLike]: `%${search}%` } }];
    if (city) where.city = city;
    if (board) where.board = board;
    if (isVerified !== undefined) where.isVerified = isVerified === 'true';
    if (isActive !== undefined) where.isActive = isActive === 'true';
    const { count, rows } = await School.findAndCountAll({ where, limit, offset, order: [['name', 'ASC']] });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createSchool = async (req, res) => {
  try {
    const school = await School.create(req.body);
    res.status(201).json({ success: true, message: 'School created', data: school });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateSchool = async (req, res) => {
  try {
    const school = await School.findByPk(req.params.id);
    if (!school) return res.status(404).json({ success: false, message: 'School not found' });
    await school.update(req.body);
    res.json({ success: true, message: 'School updated', data: school });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteSchool = async (req, res) => {
  try {
    const school = await School.findByPk(req.params.id);
    if (!school) return res.status(404).json({ success: false, message: 'School not found' });
    await school.destroy();
    res.json({ success: true, message: 'School deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getSchools, createSchool, updateSchool, deleteSchool };
