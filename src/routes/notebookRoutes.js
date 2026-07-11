const express = require('express');
const { CustomNotebookTemplate, CustomNotebookOrder } = require('../models/index');
const { protect } = require('../middlewares/auth');
const { upload, uploadBufferToCloudinary } = require('../middlewares/upload');
const { paginate, paginateResponse } = require('../utils/pagination');

const router = express.Router();

const RULINGS = ['ruled', 'plain', 'grid', 'dotted'];
const BINDINGS = ['spiral', 'stitched', 'hardbound'];

// GET /api/custom-notebooks/templates — active templates for the web builder.
// Shape fixed by the web client (NotebooksApi.templates / NotebookTemplate):
// { success, data: [{ id, name, description, basePrice, cover }] }
router.get('/templates', async (req, res) => {
  try {
    const templates = await CustomNotebookTemplate.findAll({
      where: { isActive: true },
      order: [['sortOrder', 'ASC'], ['name', 'ASC']],
    });
    res.json({
      success: true,
      data: templates.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description || undefined,
        basePrice: Number(t.basePrice),
        cover: t.cover,
      })),
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/custom-notebooks/orders
// multipart: specs + designLayers (JSON string) + `photos` files + `preview` file.
router.post(
  '/orders',
  protect,
  upload.fields([{ name: 'photos', maxCount: 8 }, { name: 'preview', maxCount: 1 }]),
  async (req, res) => {
    try {
      const {
        templateId, coverColor, ruling, binding, pages, nameOnCover,
        price, designLayers, contactName, contactPhone, address, city, pincode,
      } = req.body;

      if (!contactPhone || !address || !city) {
        return res.status(400).json({ success: false, message: 'contact phone, address and city are required' });
      }
      if (ruling && !RULINGS.includes(ruling)) {
        return res.status(400).json({ success: false, message: `ruling must be one of ${RULINGS.join(', ')}` });
      }
      if (binding && !BINDINGS.includes(binding)) {
        return res.status(400).json({ success: false, message: `binding must be one of ${BINDINGS.join(', ')}` });
      }
      const parsedPrice = Number(price);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({ success: false, message: 'price must be a positive number' });
      }

      let layers = null;
      if (designLayers) {
        try { layers = JSON.parse(designLayers); } catch {
          return res.status(400).json({ success: false, message: 'designLayers must be valid JSON' });
        }
      }

      const photoFiles = req.files?.photos || [];
      const photos = await Promise.all(photoFiles.map(async (f) => {
        const uploaded = await uploadBufferToCloudinary(f.buffer, 'gyanhub/notebook-orders');
        return uploaded.secure_url;
      }));

      let previewImage = null;
      if (req.files?.preview?.length) {
        const uploaded = await uploadBufferToCloudinary(req.files.preview[0].buffer, 'gyanhub/notebook-orders');
        previewImage = uploaded.secure_url;
      }

      const order = await CustomNotebookOrder.create({
        userId: req.user.id,
        templateId: templateId || null,
        coverColor: coverColor || null,
        ruling: ruling || 'ruled',
        binding: binding || 'spiral',
        pages: Number(pages) || 120,
        nameOnCover: nameOnCover || null,
        designLayers: layers,
        photos,
        previewImage,
        price: parsedPrice,
        contactName: contactName || null,
        contactPhone,
        address,
        city,
        pincode: pincode || null,
        status: 'pending',
      });

      res.status(201).json({ success: true, message: 'Notebook order placed. We will confirm it shortly.', data: order });
    } catch (err) { res.status(400).json({ success: false, message: err.message }); }
  },
);

// GET /api/custom-notebooks/orders/mine
router.get('/orders/mine', protect, async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { count, rows } = await CustomNotebookOrder.findAndCountAll({
      where: { userId: req.user.id },
      limit, offset,
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/custom-notebooks/orders/:id/cancel — only while still pending.
router.post('/orders/:id/cancel', protect, async (req, res) => {
  try {
    const order = await CustomNotebookOrder.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Cannot cancel an order that is already ${order.status}` });
    }
    await order.update({ status: 'cancelled' });
    res.json({ success: true, message: 'Order cancelled', data: order });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
