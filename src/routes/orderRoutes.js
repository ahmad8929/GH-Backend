const express = require('express');
const { checkout, getMyOrders, getMySales, getOrderById, cancelOrderItem } = require('../controllers/orderController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.post('/checkout', checkout);
router.get('/mine', getMyOrders);
router.get('/sales', getMySales);
router.get('/:id', getOrderById);
router.post('/items/:id/cancel', cancelOrderItem);

module.exports = router;
