const express = require('express');
const { createSubscription, getMySubscriptions } = require('../controllers/adSubscriptionController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.post('/', protect, createSubscription);
router.get('/mine', protect, getMySubscriptions);

module.exports = router;
