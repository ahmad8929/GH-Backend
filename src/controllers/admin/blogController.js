const { Op } = require('sequelize');
const { BlogPost } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');
const { uploadBufferToCloudinary, publicIdFromUrl } = require('../../middlewares/upload');
const cloudinary = require('../../config/cloudinary');

const slugify = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const uniqueSlug = async (base, excludeId) => {
  let slug = base || `post-${Date.now()}`;
  let n = 1;
  // Suffix -2, -3, … until the slug is free.
  for (;;) {
    const where = excludeId ? { slug, id: { [Op.ne]: excludeId } } : { slug };
    const clash = await BlogPost.findOne({ where });
    if (!clash) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
};

// GET /api/admin/blogs — all posts, drafts included
const getBlogs = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, status } = req.query;
    const where = {};
    if (status) where.status = status;
    if (search) where[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { slug: { [Op.iLike]: `%${search}%` } }];
    const { count, rows } = await BlogPost.findAndCountAll({
      where, limit, offset, order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/admin/blogs  (multipart: fields + optional `cover` image)
const createBlog = async (req, res) => {
  try {
    const { title, slug, excerpt, contentHtml, author } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });

    let cover = req.body.cover || null;
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/blogs');
      cover = uploaded.secure_url;
    }

    const post = await BlogPost.create({
      title,
      slug: await uniqueSlug(slugify(slug || title)),
      cover,
      excerpt: excerpt || null,
      contentHtml: contentHtml || null,
      author: author || req.user.name,
      status: 'draft',
      createdBy: req.user.id,
    });
    res.status(201).json({ success: true, message: 'Blog post created (draft)', data: post });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// PUT /api/admin/blogs/:id  (multipart: fields + optional `cover` image)
const updateBlog = async (req, res) => {
  try {
    const post = await BlogPost.findByPk(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Blog post not found' });

    const { title, slug, excerpt, contentHtml, author } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (excerpt !== undefined) updates.excerpt = excerpt;
    if (contentHtml !== undefined) updates.contentHtml = contentHtml;
    if (author !== undefined) updates.author = author;
    if (slug) updates.slug = await uniqueSlug(slugify(slug), post.id);

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'gyanhub/blogs');
      if (post.cover) {
        const publicId = publicIdFromUrl(post.cover);
        if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
      }
      updates.cover = uploaded.secure_url;
    }

    await post.update(updates);
    res.json({ success: true, message: 'Blog post updated', data: post });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// POST /api/admin/blogs/:id/publish  { publish?: boolean }
const publishBlog = async (req, res) => {
  try {
    const post = await BlogPost.findByPk(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Blog post not found' });
    const publish = req.body.publish !== false;
    await post.update(
      publish
        ? { status: 'published', publishedAt: post.publishedAt || new Date() }
        : { status: 'draft' },
    );
    res.json({ success: true, message: publish ? 'Post published' : 'Post unpublished', data: post });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// DELETE /api/admin/blogs/:id
const deleteBlog = async (req, res) => {
  try {
    const post = await BlogPost.findByPk(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: 'Blog post not found' });
    if (post.cover) {
      const publicId = publicIdFromUrl(post.cover);
      if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
    }
    await post.destroy();
    res.json({ success: true, message: 'Blog post deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = { getBlogs, createBlog, updateBlog, publishBlog, deleteBlog };
