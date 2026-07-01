const Announcement = require('../../models/Announcement');

const getAnnouncements = async (req, res) => {
  try {
    const items = await Announcement.findAll({ order: [['createdAt', 'DESC']] });
    res.json({ success: true, data: items });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createAnnouncement = async (req, res) => {
  try {
    const item = await Announcement.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, message: 'Announcement created', data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateAnnouncement = async (req, res) => {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Announcement not found' });
    await item.update(req.body);
    res.json({ success: true, message: 'Announcement updated', data: item });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const item = await Announcement.findByPk(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Announcement not found' });
    await item.destroy();
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement };
