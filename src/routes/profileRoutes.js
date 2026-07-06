const express = require('express');
const {
  getMyProfile,
  getProfileById,
  updateMyProfile,
  updateNameEmail,
  deleteMyProfile,
  uploadAvatar,
  updateMyTheme,
} = require('../controllers/profileController');
const { protect } = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/me', getMyProfile);
router.put('/me', updateMyProfile);
router.patch('/me', updateMyProfile);
router.patch('/me/info', updateNameEmail);
router.delete('/me', deleteMyProfile);
router.post('/me/avatar', upload.single('avatar'), uploadAvatar);
router.patch('/me/theme', updateMyTheme);
router.get('/:userId', getProfileById);

module.exports = router;
