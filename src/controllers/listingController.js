const { Op } = require('sequelize');
const { Listing, User, Category, School } = require('../models/index');
const { paginate, paginateResponse } = require('../utils/pagination');
const { uploadBufferToCloudinary, publicIdFromUrl } = require('../middlewares/upload');
const cloudinary = require('../config/cloudinary');

const MAX_IMAGES = 6;

// NOTE: seller is intentionally NOT included — all inventory is first-party ("Gyan Hub"),
// so no user-seller is ever exposed on public listings.
const publicListingIncludes = [
  { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
  { model: School, as: 'school', attributes: ['id', 'name'] },
];

// POST /api/listings
const createListing = async (req, res) => {
  const { title, description, price, originalPrice, condition, listingType, categoryId, schoolId, grade, subject, city, pincode } = req.body;
  if (!title) return res.status(400).json({ success: false, message: 'title is required' });
  try {
    const listing = await Listing.create({
      sellerId: req.user.id,
      title, description, price, originalPrice, condition, listingType,
      categoryId, schoolId, grade, subject, city, pincode,
      status: 'pending',
    });
    res.status(201).json({ success: true, message: 'Listing submitted for review', data: listing });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// GET /api/listings
const getListings = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, categoryId, schoolId, listingType, condition, city, minPrice, maxPrice, sort } = req.query;
    const where = { status: 'approved' };
    if (search) where[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }];
    if (categoryId) where.categoryId = categoryId;
    if (schoolId) where.schoolId = schoolId;
    if (listingType) where.listingType = listingType;
    if (condition) where.condition = condition;
    if (city) where.city = city;
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price[Op.gte] = minPrice;
      if (maxPrice) where.price[Op.lte] = maxPrice;
    }

    const orderMap = {
      price_asc: [['price', 'ASC']],
      price_desc: [['price', 'DESC']],
      newest: [['createdAt', 'DESC']],
      featured: [['isFeatured', 'DESC'], ['createdAt', 'DESC']],
    };
    const order = orderMap[sort] || orderMap.newest;

    const { count, rows } = await Listing.findAndCountAll({
      where, limit, offset, order,
      include: publicListingIncludes,
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/listings/:id
const getListingById = async (req, res) => {
  try {
    const listing = await Listing.findOne({
      where: { id: req.params.id, status: 'approved' },
      include: publicListingIncludes,
    });
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.increment('viewCount');
    res.json({ success: true, data: listing });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// GET /api/listings/mine
const getMyListings = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { status } = req.query;
    const where = { sellerId: req.user.id };
    if (status) where.status = status;
    const { count, rows } = await Listing.findAndCountAll({
      where, limit, offset,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: School, as: 'school', attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// PUT /api/listings/:id
const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.sellerId !== req.user.id) return res.status(403).json({ success: false, message: 'Not your listing' });
    if (!['pending', 'rejected'].includes(listing.status)) {
      return res.status(409).json({ success: false, message: `Cannot edit a listing with status '${listing.status}'` });
    }

    const { title, description, price, originalPrice, condition, listingType, categoryId, schoolId, grade, subject, city, pincode } = req.body;
    await listing.update({
      title, description, price, originalPrice, condition, listingType,
      categoryId, schoolId, grade, subject, city, pincode,
      status: 'pending', rejectionReason: null,
    });
    res.json({ success: true, message: 'Listing updated and resubmitted for review', data: listing });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// DELETE /api/listings/:id
const archiveListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.sellerId !== req.user.id) return res.status(403).json({ success: false, message: 'Not your listing' });
    if (listing.status === 'sold') return res.status(409).json({ success: false, message: 'Cannot archive a sold listing' });
    await listing.update({ status: 'archived' });
    res.json({ success: true, message: 'Listing archived' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// POST /api/listings/:id/images
const uploadListingImages = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.sellerId !== req.user.id) return res.status(403).json({ success: false, message: 'Not your listing' });
    if (!req.files?.length) return res.status(400).json({ success: false, message: 'No images provided' });
    if (listing.images.length + req.files.length > MAX_IMAGES) {
      return res.status(400).json({ success: false, message: `A listing can have at most ${MAX_IMAGES} images` });
    }

    const uploads = await Promise.all(
      req.files.map((file) => uploadBufferToCloudinary(file.buffer, `gyanhub/listings/${listing.id}`))
    );
    const newImages = [...listing.images, ...uploads.map((u) => u.secure_url)];
    await listing.update({ images: newImages });
    res.json({ success: true, message: 'Images uploaded', data: { images: newImages } });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

// DELETE /api/listings/:id/images
const deleteListingImage = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    if (listing.sellerId !== req.user.id) return res.status(403).json({ success: false, message: 'Not your listing' });
    const { imageUrl } = req.body;
    if (!imageUrl || !listing.images.includes(imageUrl)) {
      return res.status(400).json({ success: false, message: 'imageUrl not found on this listing' });
    }

    const publicId = publicIdFromUrl(imageUrl);
    if (publicId) {
      try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ }
    }
    const newImages = listing.images.filter((url) => url !== imageUrl);
    await listing.update({ images: newImages });
    res.json({ success: true, data: { images: newImages } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = {
  createListing, getListings, getListingById, getMyListings,
  updateListing, archiveListing, uploadListingImages, deleteListingImage,
};
