const User = require('../models/User');
const Profile = require('../models/Profile');

// GET /api/profile/me  — get own profile
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [{ model: Profile, as: 'profile' }],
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
      include: [{ model: Profile, as: 'profile' }],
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
    'address', 'city', 'country', 'website', 'socialLinks', 'expertise',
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

module.exports = { getMyProfile, getProfileById, updateMyProfile, updateNameEmail, deleteMyProfile };
