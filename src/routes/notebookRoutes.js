const express = require('express');
const { CustomNotebookTemplate } = require('../models/index');

const router = express.Router();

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

module.exports = router;
