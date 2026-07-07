const express = require('express');
const cors = require('cors');
const multer = require('multer');
require('dotenv').config();

// Load all models + associations
require('./models/index');

const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const listingRoutes = require('./routes/listingRoutes');
const cartRoutes = require('./routes/cartRoutes');
const couponRoutes = require('./routes/couponRoutes');
const orderRoutes = require('./routes/orderRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const sellbackRoutes = require('./routes/sellbackRoutes');
const adsRoutes = require('./routes/adsRoutes');
const blogRoutes = require('./routes/blogRoutes');
const notebookRoutes = require('./routes/notebookRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adPlanRoutes = require('./routes/adPlanRoutes');
const adSubscriptionRoutes = require('./routes/adSubscriptionRoutes');
const themeRoutes = require('./routes/themeRoutes');
const adminRoutes = require('./routes/admin/index');

const app = express();

// Required behind a single reverse proxy (Render, etc.) — without this,
// express-rate-limit can't correctly read the client IP from
// X-Forwarded-For and either rate-limits everyone as one IP or throws.
app.set('trust proxy', 1);

app.use(cors({ origin: process.env.ALLOWED_ORIGINS?.split(',') || '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Gyan Hub API is running', timestamp: new Date() });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/sellback', sellbackRoutes);
app.use('/api/ads', adsRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/custom-notebooks', notebookRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/ad-plans', adPlanRoutes);
app.use('/api/ad-subscriptions', adSubscriptionRoutes);
app.use('/api/themes', themeRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ success: false, message: err.message });
  }
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal Server Error' });
});

module.exports = app;
