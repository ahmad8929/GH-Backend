const express = require('express');
const {
  getMyProfile,
  getProfileById,
  updateMyProfile,
  updateNameEmail,
  deleteMyProfile,
} = require('../controllers/profileController');
const { protect } = require('../middlewares/auth');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/me', getMyProfile);
router.put('/me', updateMyProfile);
router.patch('/me/info', updateNameEmail);
router.delete('/me', deleteMyProfile);
router.get('/:userId', getProfileById);

module.exports = router;
