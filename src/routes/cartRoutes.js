const express = require('express');
const { getCart, addToCart, removeCartItem, clearCart } = require('../controllers/cartController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.get('/', getCart);
router.post('/', addToCart);
router.delete('/items/:id', removeCartItem);
router.delete('/', clearCart);

module.exports = router;
