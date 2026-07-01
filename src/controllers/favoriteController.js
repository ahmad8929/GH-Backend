const { Favorite, Listing, User, Category } = require('../models/index');
const { paginate, paginateResponse } = require('../utils/pagination');

// POST /api/favorites
const toggleFavorite = async (req, res) => {
  const { listingId } = req.body;
  if (!listingId) return res.status(400).json({ success: false, message: 'listingId is required' });
  try {
    const existing = await Favorite.findOne({ where: { userId: req.user.id, listingId } });
    if (existing) {
      await existing.destroy();
      return res.json({ success: true, message: 'Removed from favorites', data: { favorited: false } });
    }
    const listing = await Listing.findByPk(listingId);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await Favorite.create({ userId: req.user.id, listingId });
    res.status(201).json({ success: true, message: 'Added to favorites', data: { favorited: true } });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// GET /api/favorites
const getMyFavorites = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { count, rows } = await Favorite.findAndCountAll({
      where: { userId: req.user.id }, limit, offset,
      include: [{
        model: Listing, as: 'listing',
        include: [
          { model: User, as: 'seller', attributes: ['id', 'name', 'avatar'] },
          { model: Category, as: 'category', attributes: ['id', 'name'] },
        ],
      }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { toggleFavorite, getMyFavorites };
