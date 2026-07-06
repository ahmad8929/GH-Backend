const express = require('express');
const { getPublicPlans } = require('../controllers/adPlanController');

const router = express.Router();

router.get('/', getPublicPlans);

module.exports = router;
