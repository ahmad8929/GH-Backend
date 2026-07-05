const express = require('express');
const { Op } = require('sequelize');
const { Announcement } = require('../models/index');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// GET /api/announcements — active announcements for the signed-in user.
// Announcements are messages to LOGGED-IN users only (guests never see them).
router.get('/', protect, async (req, res) => {
  try {
    const now = new Date();
    const announcements = await Announcement.findAll({
      where: {
        isActive: true,
        targetRole: { [Op.in]: ['all', req.user.userType] },
        [Op.and]: [
          { [Op.or]: [{ startsAt: null }, { startsAt: { [Op.lte]: now } }] },
          { [Op.or]: [{ endsAt: null }, { endsAt: { [Op.gte]: now } }] },
        ],
      },
      order: [['createdAt', 'DESC']],
      limit: 20,
    });
    res.json({ success: true, data: announcements });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
