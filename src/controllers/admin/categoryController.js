const { Op } = require('sequelize');
const Category = require('../../models/Category');

const getCategories = async (req, res) => {
  try {
    const { parentOnly } = req.query;
    const where = parentOnly === 'true' ? { parentId: null } : {};
    const categories = await Category.findAll({
      where,
      include: [{ model: Category, as: 'subcategories' }],
      order: [['sortOrder', 'ASC'], ['name', 'ASC']],
    });
    res.json({ success: true, data: categories });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createCategory = async (req, res) => {
  try {
    if (!req.body.slug) {
      req.body.slug = req.body.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    }
    const cat = await Category.create(req.body);
    res.status(201).json({ success: true, message: 'Category created', data: cat });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateCategory = async (req, res) => {
  try {
    const cat = await Category.findByPk(req.params.id);
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found' });
    await cat.update(req.body);
    res.json({ success: true, message: 'Category updated', data: cat });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteCategory = async (req, res) => {
  try {
    const cat = await Category.findByPk(req.params.id);
    if (!cat) return res.status(404).json({ success: false, message: 'Category not found' });
    await cat.destroy();
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
