const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { User, OTP, Profile } = require('../models/index');
const generateOTP = require('../utils/generateOTP');
const { sendEmail, otpEmailTemplate } = require('../utils/sendEmail');

const signAccess = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '15m' });
const signRefresh = (id) => jwt.sign({ id }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh', { expiresIn: '7d' });

// POST /api/auth/register
const register = async (req, res) => {
  const { name, email, phone, password, userType } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'name, email, and password are required' });
  }
  try {
    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(409).json({ success: false, message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, phone, password: hashed, userType: userType || 'student' });
    await Profile.create({ userId: user.id });

    const accessToken = signAccess(user.id);
    const refreshToken = signRefresh(user.id);
    await user.update({ refreshToken });

    res.status(201).json({
      success: true,
      message: 'Registered successfully',
      accessToken,
      refreshToken,
      data: { id: user.id, name: user.name, email: user.email, userType: user.userType },
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'email and password are required' });

  try {
    const user = await User.findOne({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }
    if (user.isBanned) return res.status(403).json({ success: false, message: 'Account suspended. Contact support.' });

    const accessToken = signAccess(user.id);
    const refreshToken = signRefresh(user.id);
    await user.update({ refreshToken, lastLoginAt: new Date() });

    res.json({
      success: true,
      message: 'Login successful',
      accessToken,
      refreshToken,
      data: { id: user.id, name: user.name, email: user.email, userType: user.userType, avatar: user.avatar },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/refresh-token
const refreshToken = async (req, res) => {
  const { refreshToken: token } = req.body;
  if (!token) return res.status(400).json({ success: false, message: 'Refresh token required' });
  try {
    const secret = process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET + '_refresh';
    const decoded = jwt.verify(token, secret);
    const user = await User.findOne({ where: { id: decoded.id, refreshToken: token } });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid refresh token' });

    const accessToken = signAccess(user.id);
    const newRefresh = signRefresh(user.id);
    await user.update({ refreshToken: newRefresh });
    res.json({ success: true, accessToken, refreshToken: newRefresh });
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'email is required' });
  try {
    const user = await User.findOne({ where: { email } });
    // Always respond success to prevent email enumeration
    if (user) {
      await OTP.update({ usedAt: new Date() }, { where: { email, type: 'forgot_password', usedAt: null } });
      const code = generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      await OTP.create({ email, code, type: 'forgot_password', expiresAt });
      const tpl = otpEmailTemplate(code, 'forgot_password');
      await sendEmail({ to: email, ...tpl });
    }
    res.json({ success: true, message: 'If this email is registered, you will receive an OTP shortly' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/verify-otp
const verifyOTP = async (req, res) => {
  const { email, code, type = 'forgot_password' } = req.body;
  if (!email || !code) return res.status(400).json({ success: false, message: 'email and code are required' });
  try {
    const otp = await OTP.findOne({
      where: { email, code, type, usedAt: null, expiresAt: { [Op.gt]: new Date() } },
      order: [['createdAt', 'DESC']],
    });
    if (!otp) return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });

    res.json({ success: true, message: 'OTP verified', resetToken: Buffer.from(`${email}:${code}:${Date.now()}`).toString('base64') });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    return res.status(400).json({ success: false, message: 'email, code, and newPassword are required' });
  }
  if (newPassword.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });

  try {
    const otp = await OTP.findOne({
      where: { email, code, type: 'forgot_password', usedAt: null, expiresAt: { [Op.gt]: new Date() } },
      order: [['createdAt', 'DESC']],
    });
    if (!otp) return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });

    const hashed = await bcrypt.hash(newPassword, 12);
    await User.update({ password: hashed, refreshToken: null }, { where: { email } });
    await otp.update({ usedAt: new Date() });

    res.json({ success: true, message: 'Password reset successful. Please login.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, data: req.user });
};

module.exports = { register, login, refreshToken, forgotPassword, verifyOTP, resetPassword, getMe };
