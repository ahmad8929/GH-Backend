const { CustomNotebookTemplate } = require('../../models/index');
const { uploadBufferToCloudinary, publicIdFromUrl } = require('../../middlewares/upload');
const cloudinary = require('../../config/cloudinary');

// GET /api/admin/custom-notebooks/templates — all templates, inactive included
const getTemplates = async (req, res) => {
  try {
    const templates = await CustomNotebookTemplate.findAll({
      order: [['sortOrder', 'ASC'], ['name', 'ASC']],
    });
    res.json({ success: true, data: templates });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/admin/custom-notebooks/templates  (multipart: fields + optional `cover`)
const createTemplate = async (req, res) => {
  try {
    const { name, description, basePrice, sortOrder } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'name is required' });

    let cover = req.body.cover || null;
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/notebooks');
      cover = uploaded.secure_url;
    }

    const template = await CustomNotebookTemplate.create({
      name,
      description: description || null,
      basePrice: basePrice || 149,
      cover,
      sortOrder: sortOrder || 0,
      isActive: req.body.isActive === undefined ? true : String(req.body.isActive) === 'true',
    });
    res.status(201).json({ success: true, message: 'Template created', data: template });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// PUT /api/admin/custom-notebooks/templates/:id  (multipart)
const updateTemplate = async (req, res) => {
  try {
    const template = await CustomNotebookTemplate.findByPk(req.params.id);
    if (!template) return res.status(404).json({ success: false, message: 'Template not found' });

    const { name, description, basePrice, sortOrder, isActive } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (basePrice !== undefined && basePrice !== '') updates.basePrice = basePrice;
    if (sortOrder !== undefined && sortOrder !== '') updates.sortOrder = sortOrder;
    if (isActive !== undefined) updates.isActive = String(isActive) === 'true';

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/notebooks');
      if (template.cover) {
        const publicId = publicIdFromUrl(template.cover);
        if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
      }
      updates.cover = uploaded.secure_url;
    }

    await template.update(updates);
    res.json({ success: true, message: 'Template updated', data: template });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// DELETE /api/admin/custom-notebooks/templates/:id
const deleteTemplate = async (req, res) => {
  try {
    const template = await CustomNotebookTemplate.findByPk(req.params.id);
    if (!template) return res.status(404).json({ success: false, message: 'Template not found' });
    if (template.cover) {
      const publicId = publicIdFromUrl(template.cover);
      if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
    }
    await template.destroy();
    res.json({ success: true, message: 'Template deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getTemplates, createTemplate, updateTemplate, deleteTemplate };
