const express = require('express');
const { Op } = require('sequelize');
const { Banner } = require('../models/index');
const { protect } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');
const { createAd, getMyAds } = require('../controllers/adController');

const router = express.Router();

const SERVABLE_PLACEMENTS = [
  'home_top', 'home_mid', 'category', 'sidebar',
  'listing_detail', 'cart', 'order_success', 'account',
];

// GET /api/ads/serve?placement=home_top|home_mid|category|sidebar|listing_detail|cart|order_success|account
// Response shape is fixed by the web client (AdsApi.serve / AdCreative):
// { success: true, ads: [{ id, image, targetUrl }] }
router.get('/serve', async (req, res) => {
  try {
    const { placement } = req.query;
    if (!SERVABLE_PLACEMENTS.includes(placement)) {
      return res.status(400).json({ success: false, message: `placement must be one of ${SERVABLE_PLACEMENTS.join(', ')}` });
    }
    const now = new Date();
    const banners = await Banner.findAll({
      where: {
        position: placement,
        isActive: true,
        status: 'approved',
        [Op.and]: [
          { [Op.or]: [{ startsAt: null }, { startsAt: { [Op.lte]: now } }] },
          { [Op.or]: [{ endsAt: null }, { endsAt: { [Op.gte]: now } }] },
        ],
      },
      order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']],
    });
    res.json({
      success: true,
      ads: banners.map((b) => ({ id: b.id, image: b.image, targetUrl: b.link || '#' })),
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/ads/:id/impression — fire-and-forget metric, no auth
router.post('/:id/impression', async (req, res) => {
  try {
    await Banner.increment('impressions', { where: { id: req.params.id } });
    res.json({ success: true });
  } catch { res.json({ success: true }); }
});

// POST /api/ads/:id/click
router.post('/:id/click', async (req, res) => {
  try {
    await Banner.increment('clicks', { where: { id: req.params.id } });
    res.json({ success: true });
  } catch { res.json({ success: true }); }
});

// POST /api/ads — advertiser submits/resubmits their creative
router.post('/', protect, upload.single('image'), createAd);

// GET /api/ads/mine — advertiser's own submissions
router.get('/mine', protect, getMyAds);

module.exports = router;
