const express = require('express');
const { getListings, getListingById } = require('../controllers/listingController');

const router = express.Router();

// Public catalog only. Inventory is first-party — users cannot self-list. Items enter
// inventory via admin creation or the sell/donate intake (/api/sellback -> admin lists it).
router.get('/', getListings);
router.get('/:id', getListingById);

module.exports = router;
