const { Op } = require('sequelize');
const { Donation, User, Category } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getDonations = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { status, recipientType } = req.query;
    const where = {};
    if (status) where.status = status;
    if (recipientType) where.recipientType = recipientType;
    const { count, rows } = await Donation.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'donor', attributes: ['id', 'name', 'email'] },
        { model: Category, as: 'category', attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const updateDonation = async (req, res) => {
  try {
    const item = await Donation.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Donation not found' });
    await item.update(req.body);
    res.json({ success: true, message: 'Donation updated', data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

module.exports = { getDonations, updateDonation };
