const { Op } = require('sequelize');
const Coupon = require('../../models/Coupon');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getCoupons = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, isActive, type } = req.query;
    const where = {};
    if (search) where.code = { [Op.iLike]: `%${search}%` };
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (type) where.type = type;
    const { count, rows } = await Coupon.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, message: 'Coupon created', data: coupon });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByPk(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    await coupon.update(req.body);
    res.json({ success: true, message: 'Coupon updated', data: coupon });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const toggleCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByPk(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    await coupon.update({ isActive: !coupon.isActive });
    res.json({ success: true, message: `Coupon ${coupon.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findByPk(req.params.id);
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    await coupon.destroy();
    res.json({ success: true, message: 'Coupon deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getCoupons, createCoupon, updateCoupon, toggleCoupon, deleteCoupon };
