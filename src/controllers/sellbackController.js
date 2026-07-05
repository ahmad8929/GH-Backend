const { SellbackRequest, Category, Listing } = require('../models/index');
const { paginate, paginateResponse } = require('../utils/pagination');
const { uploadBufferToCloudinary } = require('../middlewares/upload');

const VALID_KINDS = ['sell', 'donate'];

// POST /api/sellback  (multipart: item fields + optional image files)
const createRequest = async (req, res) => {
  try {
    const {
      kind, title, description, condition, categoryId, expectedPrice,
      contactName, contactPhone, pickupAddress, city, pincode,
    } = req.body;

    if (!VALID_KINDS.includes(kind)) {
      return res.status(400).json({ success: false, message: "kind must be 'sell' or 'donate'" });
    }
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });
    if (!pickupAddress || !city || !contactPhone) {
      return res.status(400).json({ success: false, message: 'pickup address, city and contact phone are required' });
    }

    let images = [];
    if (req.files?.length) {
      const uploads = await Promise.all(req.files.map((f) => uploadBufferToCloudinary(f.buffer, 'gyanhub/sellback')));
      images = uploads.map((u) => u.secure_url);
    } else if (Array.isArray(req.body.images)) {
      images = req.body.images;
    }

    const request = await SellbackRequest.create({
      userId: req.user.id,
      kind,
      title,
      description,
      condition: condition || 'good',
      categoryId: categoryId || null,
      images,
      expectedPrice: kind === 'sell' ? (expectedPrice || null) : null,
      contactName,
      contactPhone,
      pickupAddress,
      city,
      pincode,
      status: 'pending',
      payoutStatus: 'not_applicable',
    });

    res.status(201).json({ success: true, message: 'Request submitted. We will review it and schedule a pickup.', data: request });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// GET /api/sellback/mine
const getMyRequests = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const where = { userId: req.user.id };
    if (req.query.status) where.status = req.query.status;
    const { count, rows } = await SellbackRequest.findAndCountAll({
      where, limit, offset, order: [['createdAt', 'DESC']],
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Listing, as: 'resultListing', attributes: ['id', 'title', 'price', 'status'] },
      ],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/sellback/:id/cancel  (only before pickup)
const cancelRequest = async (req, res) => {
  try {
    const request = await SellbackRequest.findByPk(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    if (request.userId !== req.user.id) return res.status(403).json({ success: false, message: 'Not your request' });
    if (!['pending', 'approved', 'pickup_scheduled'].includes(request.status)) {
      return res.status(409).json({ success: false, message: `Cannot cancel a request that is already '${request.status}'` });
    }
    await request.update({ status: 'cancelled' });
    res.json({ success: true, message: 'Request cancelled', data: request });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { createRequest, getMyRequests, cancelRequest };
