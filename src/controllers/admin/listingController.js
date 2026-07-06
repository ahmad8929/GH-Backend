const { Op } = require('sequelize');
const { Listing, User, Category, School } = require('../../models/index');
const { paginate, paginateResponse } = require('../../utils/pagination');
const { uploadBufferToCloudinary, publicIdFromUrl } = require('../../middlewares/upload');
const { getFirstPartySeller } = require('../../utils/firstParty');

const MAX_IMAGES = 6;
const EDITABLE_FIELDS = [
  'title', 'description', 'price', 'originalPrice', 'condition', 'listingType',
  'categoryId', 'schoolId', 'grade', 'subject', 'city', 'pincode',
];

const getListings = async (req, res) => {
  try {
    const { page, limit, offset } = paginate(req.query);
    const { search, status, listingType, categoryId, schoolId, isFeatured, condition } = req.query;
    const where = {};
    if (search) where[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }];
    if (status) where.status = status;
    if (listingType) where.listingType = listingType;
    if (categoryId) where.categoryId = categoryId;
    if (schoolId) where.schoolId = schoolId;
    if (isFeatured !== undefined) where.isFeatured = isFeatured === 'true';
    if (condition) where.condition = condition;

    const { count, rows } = await Listing.findAndCountAll({
      where, limit, offset,
      include: [
        { model: User, as: 'seller', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: School, as: 'school', attributes: ['id', 'name'] },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ success: true, ...paginateResponse(rows, count, page, limit) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const createListing = async (req, res) => {
  const { title, description, price, originalPrice, condition, listingType, categoryId, schoolId, grade, subject, city, pincode, isFeatured } = req.body;
  if (!title) return res.status(400).json({ success: false, message: 'title is required' });
  if (req.files?.length > MAX_IMAGES) {
    return res.status(400).json({ success: false, message: `A listing can have at most ${MAX_IMAGES} images` });
  }
  try {
    const sellerId = await getFirstPartySeller();
    const listing = await Listing.create({
      sellerId,
      title, description, price: price || null, originalPrice: originalPrice || null, condition, listingType,
      categoryId: categoryId || null, schoolId: schoolId || null, grade, subject, city, pincode,
      isFeatured: isFeatured === 'true' || isFeatured === true,
      status: 'approved',
    });

    if (req.files?.length) {
      const uploads = await Promise.all(
        req.files.map((file) => uploadBufferToCloudinary(file.buffer, `gyanhub/listings/${listing.id}`))
      );
      await listing.update({ images: uploads.map((u) => u.secure_url) });
    }

    const withIncludes = await Listing.findByPk(listing.id, {
      include: [
        { model: User, as: 'seller', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: School, as: 'school', attributes: ['id', 'name'] },
      ],
    });
    res.status(201).json({ success: true, message: 'Listing created', data: withIncludes });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });

    const patch = {};
    for (const key of EDITABLE_FIELDS) {
      if (req.body[key] !== undefined) patch[key] = req.body[key] || null;
    }
    if (req.body.isFeatured !== undefined) patch.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;

    if (req.files?.length) {
      if (listing.images.length + req.files.length > MAX_IMAGES) {
        return res.status(400).json({ success: false, message: `A listing can have at most ${MAX_IMAGES} images` });
      }
      const uploads = await Promise.all(
        req.files.map((file) => uploadBufferToCloudinary(file.buffer, `gyanhub/listings/${listing.id}`))
      );
      patch.images = [...listing.images, ...uploads.map((u) => u.secure_url)];
    }

    await listing.update(patch);
    const withIncludes = await Listing.findByPk(listing.id, {
      include: [
        { model: User, as: 'seller', attributes: ['id', 'name', 'email', 'avatar'] },
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: School, as: 'school', attributes: ['id', 'name'] },
      ],
    });
    res.json({ success: true, message: 'Listing updated', data: withIncludes });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const deleteListingImage = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    const { imageUrl } = req.body;
    if (!imageUrl || !listing.images.includes(imageUrl)) {
      return res.status(400).json({ success: false, message: 'imageUrl not found on this listing' });
    }
    const publicId = publicIdFromUrl(imageUrl);
    if (publicId) {
      try { await require('../../config/cloudinary').uploader.destroy(publicId); } catch { /* best effort */ }
    }
    await listing.update({ images: listing.images.filter((img) => img !== imageUrl) });
    res.json({ success: true, message: 'Image removed', data: { images: listing.images } });
  } catch (err) { res.status(400).json({ success: false, message: err.message }); }
};

const approveListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.update({ status: 'approved', rejectionReason: null });
    res.json({ success: true, message: 'Listing approved' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const rejectListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.update({ status: 'rejected', rejectionReason: req.body.reason || 'Does not meet platform standards' });
    res.json({ success: true, message: 'Listing rejected' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const featureListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    const { isFeatured, featuredUntil } = req.body;
    await listing.update({ isFeatured: isFeatured !== false, featuredUntil: featuredUntil || null });
    res.json({ success: true, message: `Listing ${isFeatured !== false ? 'featured' : 'unfeatured'}` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) return res.status(404).json({ success: false, message: 'Listing not found' });
    await listing.update({ status: 'archived', adminNote: req.body?.reason });
    res.json({ success: true, message: 'Listing archived' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

module.exports = {
  getListings, createListing, updateListing, deleteListingImage,
  approveListing, rejectListing, featureListing, deleteListing,
};
