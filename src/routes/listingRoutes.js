const express = require('express');
const {
  createListing, getListings, getListingById, getMyListings,
  updateListing, archiveListing, uploadListingImages, deleteListingImage,
} = require('../controllers/listingController');
const { protect } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

const router = express.Router();

router.get('/', getListings);
router.get('/mine', protect, getMyListings);
router.get('/:id', getListingById);
router.post('/', protect, createListing);
router.put('/:id', protect, updateListing);
router.delete('/:id', protect, archiveListing);
router.post('/:id/images', protect, upload.array('images', 6), uploadListingImages);
router.delete('/:id/images', protect, deleteListingImage);

module.exports = router;
