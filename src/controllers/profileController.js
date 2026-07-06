const User = require('../models/User');
const Profile = require('../models/Profile');
const Theme = require('../models/Theme');
const cloudinary = require('../config/cloudinary');
const { uploadBufferToCloudinary, publicIdFromUrl } = require('../middlewares/upload');

// GET /api/profile/me  — get own profile (includes selected theme, if any — no separate endpoint for it)
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Profile, as: 'profile', include: [{ model: Theme, as: 'theme' }] }],
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/profile/:userId  — get any user's profile (public)
const getProfileById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.userId, {
      attributes: ['id', 'name', 'email', 'role', 'createdAt'],
      include: [{ model: Profile, as: 'profile', include: [{ model: Theme, as: 'theme' }] }],
    });
    if (!user) return res.status(404).json({ success: false, message: 'Profile not found' });

    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/profile/me  — create or update own profile
const updateMyProfile = async (req, res) => {
  const allowed = [
    'bio', 'avatar', 'phone', 'dateOfBirth', 'gender',
    'address', 'city', 'country', 'website', 'socialLinks', 'expertise', 'isAdvertiser',
  ];

  const updates = {};
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  });

  try {
    const [profile, created] = await Profile.upsert(
      { userId: req.user.id, ...updates },
      { returning: true }
    );

    res.status(created ? 201 : 200).json({
      success: true,
      message: created ? 'Profile created' : 'Profile updated',
      data: profile,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// PATCH /api/profile/me/name-email  — update name/email on User
const updateNameEmail = async (req, res) => {
  const { name, email } = req.body;
  try {
    const user = await User.findByPk(req.user.id);
    if (name) user.name = name;
    if (email) user.email = email;
    await user.save();

    const { password: _, ...userData } = user.toJSON();
    res.json({ success: true, message: 'User info updated', data: userData });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// DELETE /api/profile/me  — delete profile details (keeps user account)
const deleteMyProfile = async (req, res) => {
  try {
    const deleted = await Profile.destroy({ where: { userId: req.user.id } });
    if (!deleted) return res.status(404).json({ success: false, message: 'No profile to delete' });

    res.json({ success: true, message: 'Profile deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/profile/me/avatar  — upload/replace avatar image
const uploadAvatar = async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No image provided' });
  try {
    const user = await User.findByPk(req.user.id);
    const oldAvatar = user.avatar;

    const result = await uploadBufferToCloudinary(req.file.buffer, `gyanhub/avatars/${req.user.id}`);
    const avatarUrl = result.secure_url;

    await user.update({ avatar: avatarUrl });
    await Profile.upsert({ userId: req.user.id, avatar: avatarUrl });

    if (oldAvatar) {
      const publicId = publicIdFromUrl(oldAvatar);
      if (publicId) { try { await cloudinary.uploader.destroy(publicId); } catch { /* best-effort */ } }
    }

    res.json({ success: true, message: 'Avatar updated', data: { avatar: avatarUrl } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// PATCH /api/profile/me/theme  — select (or clear, with themeId: null) the user's theme.
// Kept separate from updateMyProfile's generic whitelist so the active-only rule can't be bypassed.
const updateMyTheme = async (req, res) => {
  const { themeId } = req.body;
  try {
    if (themeId) {
      const theme = await Theme.findOne({ where: { id: themeId, isActive: true } });
      if (!theme) return res.status(400).json({ success: false, message: 'Theme not found or inactive' });
    }

    const [profile] = await Profile.upsert(
      { userId: req.user.id, selectedThemeId: themeId || null },
      { returning: true }
    );
    const withTheme = await Profile.findByPk(profile.id, { include: [{ model: Theme, as: 'theme' }] });

    res.json({ success: true, message: themeId ? 'Theme applied' : 'Theme reset to default', data: withTheme });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = { getMyProfile, getProfileById, updateMyProfile, updateNameEmail, deleteMyProfile, uploadAvatar, updateMyTheme };
