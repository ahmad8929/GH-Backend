const { Op } = require('sequelize');
const { Listing, User, Category, School } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');

const getListings = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, status, listingType, categoryId, schoolId, isFeatured, condition } = req.query;
    const where = {};
    if (search) where[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }];
    if (status) where.status = status;
    if (listingType) where.listingType = listingType;
    if (categoryId) where.categoryId = categoryId;
    if (schoolId) where.schoolId = schoolId;
    if (isFeatured !== undefined) where.isFeatured = isFeatured === 'true';
    if (condition) where.condition = condition;

    const { count, rows } = await Listing.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'seller', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: School, as: 'school', attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const approveListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.update({ status: 'approved', rejectionReason: null });
    res.json({ success: true, message: 'Listing approved' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const rejectListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.update({ status: 'rejected', rejectionReason: req.body.reason || 'Does not meet platform standards' });
    res.json({ success: true, message: 'Listing rejected' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const featureListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    const { isFeatured, featuredUntil } = req.body;
    await listing.update({ isFeatured: isFeatured !== false, featuredUntil: featuredUntil || null });
    res.json({ success: true, message: `Listing ${isFeatured !== false ? 'featured' : 'unfeatured'}` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.update({ status: 'archived', adminNote: req.body.reason });
    res.json({ success: true, message: 'Listing archived' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getListings, approveListing, rejectListing, featureListing, deleteListing };
