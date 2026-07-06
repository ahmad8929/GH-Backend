const { Banner, AdSubscription, AdPlan } = require('../models/index');
const { uploadBufferToCloudinary } = require('../middlewares/upload');

// POST /api/ads — advertiser submits (or resubmits) the creative for an active subscription.
// Placement is an admin decision (set/changed via the admin edit endpoint), not something
// the advertiser chooses — new submissions always default to 'home_top'.
const createAd = async (req, res) => {
  const { subscriptionId, businessName, title, description, targetUrl, contactPhone, contactEmail } = req.body;
  if (!subscriptionId) return res.status(400).json({ success: false, message: 'subscriptionId is required' });
  if (!title) return res.status(400).json({ success: false, message: 'title is required' });

  try {
    const subscription = await AdSubscription.findOne({ where: { id: subscriptionId, userId: req.user.id, status: 'active' } });
    if (!subscription) return res.status(404).json({ success: false, message: 'Active subscription not found' });

    let existing = await Banner.findOne({ where: { subscriptionId } });
    if (!existing && !req.file) {
      return res.status(400).json({ success: false, message: 'A creative image is required' });
    }

    const fields = {
      businessName, title, description,
      link: targetUrl || null,
      position: existing?.position || 'home_top',
      contactPhone, contactEmail,
      userId: req.user.id,
      subscriptionId,
      status: 'pending',
      rejectionReason: null,
    };

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/ads');
      fields.image = uploaded.secure_url;
    }

    const wasExisting = !!existing;
    if (existing) {
      await existing.update(fields);
    } else {
      existing = await Banner.create(fields);
    }

    res.status(wasExisting ? 200 : 201).json({ success: true, message: 'Ad submitted for review', data: existing });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// GET /api/ads/mine — the caller's own submitted ads
const getMyAds = async (req, res) => {
  try {
    const ads = await Banner.findAll({
      where: { userId: req.user.id },
      include: [{ model: AdSubscription, as: 'subscription', include: [{ model: AdPlan, as: 'plan', attributes: ['id', 'name'] }] }],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, data: ads });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { createAd, getMyAds };
