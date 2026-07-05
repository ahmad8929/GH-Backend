const express = require('express');
const { Op } = require('sequelize');
const { Notification, DeviceToken } = require('../models/index');
const { protect } = require('../middlewares/auth');
const { paginate, paginateResponse } = require('../utils/pagination');

const router = express.Router();

router.use(protect);

// GET /api/notifications — the user's notifications (direct + broadcasts)
router.get('/', async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { count, rows } = await Notification.findAndCountAll({
      where: {
        [Op.or]: [
          { userId: req.user.id },
          // Broadcasts are stored once with no userId
          { userId: null, targetRole: { [Op.in]: ['all', req.user.userType] } },
        ],
      },
      limit, offset,
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/notifications/read/:id — mark one of the user's own rows read
router.post('/read/:id', async (req, res) => {
  try {
    const notification = await Notification.findOne({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    await notification.update({ isRead: true, readAt: new Date() });
    res.json({ success: true, data: notification });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/notifications/devices — register/refresh a device token for push
router.post('/devices', async (req, res) => {
  const { token, platform } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'token is required' });
  try {
    const [device] = await DeviceToken.upsert({
      userId: req.user.id,
      token,
      platform: platform || 'android',
      lastSeenAt: new Date(),
    }, { conflictFields: ['token'] });
    res.status(201).json({ success: true, message: 'Device registered', data: device });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
});

module.exports = router;
