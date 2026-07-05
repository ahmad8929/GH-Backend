const Banner = require('../../models/Banner');
const { uploadBufferToCloudinary, publicIdFromUrl } = require('../../middlewares/upload');
const cloudinary = require('../../config/cloudinary');

/* Banners double as ad creatives: the public /api/ads/serve endpoint serves
   active banners by placement and tracks impressions/clicks. Create/update
   accept multipart with an optional `image` file (Cloudinary) or an image URL. */

const cleanBody = (body) => {
  const out = { ...body };
  // Multipart fields arrive as strings; empty date strings break Sequelize.
  for (const key of ['startsAt', 'endsAt']) {
    if (out[key] === '') out[key] = null;
  }
  if (out.isActive !== undefined) out.isActive = String(out.isActive) === 'true';
  if (out.sortOrder === '') delete out.sortOrder;
  // Metrics are server-owned.
  delete out.impressions;
  delete out.clicks;
  return out;
};

const getBanners = async (req, res) => {
  try {
    const banners = await Banner.findAll({ order: [['position', 'ASC'], ['sortOrder', 'ASC']] });
    res.json({ success: true, data: banners });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createBanner = async (req, res) => {
  try {
    const body = cleanBody(req.body);
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/ads');
      body.image = uploaded.secure_url;
    }
    if (!body.image) return res.status(400).json({ success: false, message: 'An image (file or URL) is required' });
    const banner = await Banner.create({ ...body, createdBy: req.user.id });
    res.status(201).json({ success: true, message: 'Ad created', data: banner });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateBanner = async (req, res) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Ad not found' });
    const body = cleanBody(req.body);
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/ads');
      if (banner.image?.includes('res.cloudinary.com')) {
        const publicId = publicIdFromUrl(banner.image);
        if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
      }
      body.image = uploaded.secure_url;
    }
    await banner.update(body);
    res.json({ success: true, message: 'Ad updated', data: banner });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findByPk(req.params.id);
    if (!banner) return res.status(404).json({ success: false, message: 'Ad not found' });
    if (banner.image?.includes('res.cloudinary.com')) {
      const publicId = publicIdFromUrl(banner.image);
      if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
    }
    await banner.destroy();
    res.json({ success: true, message: 'Ad deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getBanners, createBanner, updateBanner, deleteBanner };
