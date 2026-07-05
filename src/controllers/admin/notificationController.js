const { User, Notification, DeviceToken } = require('../../models/index');
const { Op } = require('sequelize');
const { sendPush } = require('../../utils/fcm');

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

    // Best-effort FCM push to matching device tokens. No creds / no tokens
    // → the notification is stored and push silently no-ops.
    let pushed = 0;
    try {
      const deviceWhere = {};
      if (userIds && userIds.length > 0) {
        deviceWhere.userId = { [Op.in]: userIds };
      } else if (targetRole && targetRole !== 'all') {
        const users = await User.findAll({ where: { userType: targetRole }, attributes: ['id'] });
        deviceWhere.userId = { [Op.in]: users.map((u) => u.id) };
      }
      const devices = await DeviceToken.findAll({ where: deviceWhere, attributes: ['token'] });
      const result = await sendPush(devices.map((d) => d.token), { title, body, data });
      pushed = result.pushed;
    } catch (pushErr) {
      console.warn('Push delivery skipped:', pushErr.message);
    }

    res.json({
      success: true,
      message: `Notification sent to ${notifications.length} recipient(s)${pushed ? `, pushed to ${pushed} device(s)` : ''}`,
      data: { stored: notifications.length, pushed },
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const getNotifications = async (req, res) => {
  try {
    const notifs = await Notification.findAll({ order: [['createdAt', 'DESC']], limit: 100 });
    res.json({ success: true, data: notifs });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { sendNotification, getNotifications };
