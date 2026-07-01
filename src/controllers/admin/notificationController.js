const { User, Notification } = require('../../models/index');
const { Op } = require('sequelize');

// POST /api/admin/notifications/send
const sendNotification = async (req, res) => {
  try {
    const { title, body, type, targetRole, userIds, data } = req.body;
    if (!title || !body) return res.status(400).json({ success: false, message: 'title and body are required' });

    let notifications = [];
    if (userIds && userIds.length > 0) {
      notifications = userIds.map((uid) => ({ userId: uid, title, body, type: type || 'system', data: data || {}, sentBy: req.user.id }));
    } else if (targetRole && targetRole !== 'all') {
      const users = await User.findAll({ where: { userType: targetRole, isActive: true, isBanned: false }, attributes: ['id'] });
      notifications = users.map((u) => ({ userId: u.id, title, body, type: type || 'system', targetRole, data: data || {}, sentBy: req.user.id }));
    } else {
      // Broadcast — store as a single record with no userId
      notifications = [{ userId: null, title, body, type: type || 'announcement', targetRole: 'all', data: data || {}, sentBy: req.user.id }];
    }

    await Notification.bulkCreate(notifications);
    res.json({ success: true, message: `Notification sent to ${notifications.length} recipient(s)` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getNotifications = async (req, res) => {
  try {
    const notifs = await Notification.findAll({ order: [['createdAt', 'DESC']], limit: 100 });
    res.json({ success: true, data: notifs });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { sendNotification, getNotifications };
