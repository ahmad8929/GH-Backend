const express = require('express');
const { BlogPost } = require('../models/index');
const { paginate, paginateResponse } = require('../utils/pagination');

const router = express.Router();

// GET /api/blogs?page= — published posts only
router.get('/', async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { count, rows } = await BlogPost.findAndCountAll({
      where: { status: 'published' },
      limit, offset,
      order: [['publishedAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/blogs/:slug — a single published post
router.get('/:slug', async (req, res) => {
  try {
    const post = await BlogPost.findOne({ where: { slug: req.params.slug, status: 'published' } });
    if (!post) return res.status(404).json({ success: false, message: 'Article not found' });
    res.json({ success: true, data: post });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
