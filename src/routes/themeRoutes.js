const express = require('express');
const { getPublicThemes } = require('../controllers/themeController');

const router = express.Router();

router.get('/', getPublicThemes);

module.exports = router;
