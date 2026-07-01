const Banner = require('../../models/Banner');

const getBanners = async (req, res) => {
  try {
    const banners = await Banner.findAll({ order: [['position', 'ASC'], ['sortOrder', 'ASC']] });
    res.json({ success: true, data: banners });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createBanner = async (req, res) => {
  try {
    const banner = await Banner.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, message: 'Banner created', data: banner });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateBanner = async (req, res) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Banner not found' });
    await banner.update(req.body);
    res.json({ success: true, message: 'Banner updated', data: banner });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Banner not found' });
    await banner.destroy();
    res.json({ success: true, message: 'Banner deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getBanners, createBanner, updateBanner, deleteBanner };
