const express = require('express');
const { toggleFavorite, getMyFavorites } = require('../controllers/favoriteController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

router.use(protect);

router.get('/', getMyFavorites);
router.post('/', toggleFavorite);

module.exports = router;
