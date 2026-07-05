const express = require('express');
const { protect } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');
const { createRequest, getMyRequests, cancelRequest } = require('../controllers/sellbackController');

const router = express.Router();

router.post('/', protect, upload.array('images', 6), createRequest);
router.get('/mine', protect, getMyRequests);
router.post('/:id/cancel', protect, cancelRequest);

module.exports = router;
