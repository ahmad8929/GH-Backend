const { Op } = require('sequelize');
const { Report, User, Listing } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getReports = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { status, reason } = req.query;
    const where = {};
    if (status) where.status = status;
    if (reason) where.reason = reason;
    const { count, rows } = await Report.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'reporter', attributes: ['id', 'name', 'email'] },
        { model: Listing, as: 'listing', attributes: ['id', 'title', 'images', 'status'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const resolveReport = async (req, res) => {
  try {
    const report = await Report.findByPk(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    const { status, resolution } = req.body;
    await report.update({ status: status || 'resolved', resolution, resolvedBy: req.user.id, resolvedAt: new Date() });
    res.json({ success: true, message: 'Report resolved' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getReports, resolveReport };
