const express = require('express');
const router = express.Router();

const { adminOnly } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/rbac');
const { authLimiter } = require('../../middlewares/rateLimiter');

const adminAuth = require('../../controllers/admin/authController');
const roleCtrl = require('../../controllers/admin/roleController');
const userCtrl = require('../../controllers/admin/userController');
const schoolCtrl = require('../../controllers/admin/schoolController');
const categoryCtrl = require('../../controllers/admin/categoryController');
const listingCtrl = require('../../controllers/admin/listingController');
const orderCtrl = require('../../controllers/admin/orderController');
const couponCtrl = require('../../controllers/admin/couponController');
const reportCtrl = require('../../controllers/admin/reportController');
const bannerCtrl = require('../../controllers/admin/bannerController');
const announcementCtrl = require('../../controllers/admin/announcementController');
const analyticsCtrl = require('../../controllers/admin/analyticsController');
const adAnalyticsCtrl = require('../../controllers/admin/adAnalyticsController');
const donationCtrl = require('../../controllers/admin/donationController');
const deliveryCtrl = require('../../controllers/admin/deliveryController');
const notifCtrl = require('../../controllers/admin/notificationController');
const sellbackCtrl = require('../../controllers/admin/sellbackController');
const blogCtrl = require('../../controllers/admin/blogController');
const notebookCtrl = require('../../controllers/admin/notebookController');
const adPlanCtrl = require('../../controllers/admin/adPlanController');
const themeCtrl = require('../../controllers/admin/themeController');
const { upload } = require('../../middlewares/upload');

// --- Auth (public) ---
router.post('/auth/login', authLimiter, adminAuth.adminLogin);
router.get('/auth/me', adminOnly, adminAuth.adminMe);

// All routes below require admin
router.use(adminOnly);

// Analytics
router.get('/analytics/dashboard', requirePermission('analytics.view'), analyticsCtrl.getDashboardStats);
router.get('/analytics/ads', requirePermission('analytics.view'), adAnalyticsCtrl.getAdAnalytics);

// Roles (super admin only via permission)
router.get('/roles', requirePermission('roles.manage'), roleCtrl.getRoles);
router.get('/roles/permissions', requirePermission('roles.manage'), roleCtrl.getAllPermissions);
router.post('/roles', requirePermission('roles.manage'), roleCtrl.createRole);
router.put('/roles/:id', requirePermission('roles.manage'), roleCtrl.updateRole);
router.delete('/roles/:id', requirePermission('roles.manage'), roleCtrl.deleteRole);

// Users
router.get('/users', requirePermission('users.view'), userCtrl.getUsers);
router.get('/users/:id', requirePermission('users.view'), userCtrl.getUserById);
router.post('/users/:id/ban', requirePermission('users.ban'), userCtrl.banUser);
router.post('/users/:id/unban', requirePermission('users.ban'), userCtrl.unbanUser);
router.post('/users/:id/assign-role', requirePermission('roles.manage'), userCtrl.assignRole);
router.post('/users/:id/revoke-role', requirePermission('roles.manage'), userCtrl.revokeRole);

// Schools
router.get('/schools', requirePermission('schools.view'), schoolCtrl.getSchools);
router.post('/schools', requirePermission('schools.manage'), schoolCtrl.createSchool);
router.put('/schools/:id', requirePermission('schools.manage'), schoolCtrl.updateSchool);
router.delete('/schools/:id', requirePermission('schools.manage'), schoolCtrl.deleteSchool);

// Categories
router.get('/categories', requirePermission('categories.view'), categoryCtrl.getCategories);
router.post('/categories', requirePermission('categories.manage'), categoryCtrl.createCategory);
router.put('/categories/:id', requirePermission('categories.manage'), categoryCtrl.updateCategory);
router.delete('/categories/:id', requirePermission('categories.manage'), categoryCtrl.deleteCategory);

// Listings
router.get('/listings', requirePermission('listings.view'), listingCtrl.getListings);
router.post('/listings', requirePermission('listings.create'), upload.array('images', 6), listingCtrl.createListing);
router.put('/listings/:id', requirePermission('listings.create'), upload.array('images', 6), listingCtrl.updateListing);
router.delete('/listings/:id/images', requirePermission('listings.create'), listingCtrl.deleteListingImage);
router.post('/listings/:id/approve', requirePermission('listings.approve'), listingCtrl.approveListing);
router.post('/listings/:id/reject', requirePermission('listings.approve'), listingCtrl.rejectListing);
router.post('/listings/:id/feature', requirePermission('listings.feature'), listingCtrl.featureListing);
router.delete('/listings/:id', requirePermission('listings.delete'), listingCtrl.deleteListing);

// Orders
router.get('/orders', requirePermission('orders.view'), orderCtrl.getOrders);
router.put('/order-items/:id/status', requirePermission('orders.manage'), orderCtrl.updateOrderItemStatus);
router.post('/order-items/:id/assign-delivery', requirePermission('orders.manage'), orderCtrl.assignDeliveryAgent);

// Coupons
router.get('/coupons', requirePermission('coupons.view'), couponCtrl.getCoupons);
router.post('/coupons', requirePermission('coupons.manage'), couponCtrl.createCoupon);
router.put('/coupons/:id', requirePermission('coupons.manage'), couponCtrl.updateCoupon);
router.post('/coupons/:id/toggle', requirePermission('coupons.manage'), couponCtrl.toggleCoupon);
router.delete('/coupons/:id', requirePermission('coupons.manage'), couponCtrl.deleteCoupon);

// Reports
router.get('/reports', requirePermission('reports.view'), reportCtrl.getReports);
router.post('/reports/:id/resolve', requirePermission('reports.manage'), reportCtrl.resolveReport);

// Ads (banners repurposed as ad creatives; served publicly via /api/ads)
router.get('/banners', requirePermission('banners.view'), bannerCtrl.getBanners);
router.post('/banners', requirePermission('banners.manage'), upload.single('image'), bannerCtrl.createBanner);
router.put('/banners/:id', requirePermission('banners.manage'), upload.single('image'), bannerCtrl.updateBanner);
router.delete('/banners/:id', requirePermission('banners.manage'), bannerCtrl.deleteBanner);
router.post('/banners/:id/approve', requirePermission('banners.manage'), bannerCtrl.approveBanner);
router.post('/banners/:id/reject', requirePermission('banners.manage'), bannerCtrl.rejectBanner);

// Blogs
router.get('/blogs', requirePermission('blogs.view'), blogCtrl.getBlogs);
router.post('/blogs', requirePermission('blogs.manage'), upload.single('cover'), blogCtrl.createBlog);
router.put('/blogs/:id', requirePermission('blogs.manage'), upload.single('cover'), blogCtrl.updateBlog);
router.post('/blogs/:id/publish', requirePermission('blogs.manage'), blogCtrl.publishBlog);
router.delete('/blogs/:id', requirePermission('blogs.manage'), blogCtrl.deleteBlog);

// Custom notebook templates
router.get('/custom-notebooks/templates', requirePermission('notebooks.view'), notebookCtrl.getTemplates);
router.post('/custom-notebooks/templates', requirePermission('notebooks.manage'), upload.single('cover'), notebookCtrl.createTemplate);
router.put('/custom-notebooks/templates/:id', requirePermission('notebooks.manage'), upload.single('cover'), notebookCtrl.updateTemplate);
router.delete('/custom-notebooks/templates/:id', requirePermission('notebooks.manage'), notebookCtrl.deleteTemplate);

// Announcements
router.get('/announcements', requirePermission('announcements.view'), announcementCtrl.getAnnouncements);
router.post('/announcements', requirePermission('announcements.manage'), announcementCtrl.createAnnouncement);
router.put('/announcements/:id', requirePermission('announcements.manage'), announcementCtrl.updateAnnouncement);
router.delete('/announcements/:id', requirePermission('announcements.manage'), announcementCtrl.deleteAnnouncement);

// Donations (legacy give-away model — superseded by Sell/Donate Intake below)
router.get('/donations', requirePermission('donations.view'), donationCtrl.getDonations);
router.put('/donations/:id', requirePermission('donations.manage'), donationCtrl.updateDonation);

// Sell/Donate Intake (pickup -> inspect -> list as first-party inventory)
router.get('/sellback', requirePermission('sellback.view'), sellbackCtrl.getRequests);
router.get('/sellback/:id', requirePermission('sellback.view'), sellbackCtrl.getRequestById);
router.patch('/sellback/:id', requirePermission('sellback.manage'), sellbackCtrl.updateRequest);
router.post('/sellback/:id/list', requirePermission('sellback.manage'), sellbackCtrl.listRequest);

// Delivery
router.get('/delivery/agents', requirePermission('delivery.view'), deliveryCtrl.getAgents);
router.post('/delivery/agents/:id/verify', requirePermission('delivery.manage'), deliveryCtrl.verifyAgent);
router.post('/delivery/agents/:id/toggle', requirePermission('delivery.manage'), deliveryCtrl.toggleAgent);

// Notifications
router.get('/notifications', requirePermission('notifications.send'), notifCtrl.getNotifications);
router.post('/notifications/send', requirePermission('notifications.send'), notifCtrl.sendNotification);

// Ad Plans
router.get('/ad-plans', requirePermission('adplans.view'), adPlanCtrl.getPlans);
router.post('/ad-plans', requirePermission('adplans.manage'), adPlanCtrl.createPlan);
router.put('/ad-plans/:id', requirePermission('adplans.manage'), adPlanCtrl.updatePlan);
router.post('/ad-plans/:id/toggle', requirePermission('adplans.manage'), adPlanCtrl.togglePlan);
router.delete('/ad-plans/:id', requirePermission('adplans.manage'), adPlanCtrl.deletePlan);
router.get('/ad-plans/:id/subscriptions', requirePermission('adplans.view'), adPlanCtrl.getPlanSubscriptions);
router.get('/ad-subscriptions', requirePermission('adplans.view'), adPlanCtrl.getAllSubscriptions);

// Themes
router.get('/themes', requirePermission('themes.view'), themeCtrl.getThemes);
router.post('/themes', requirePermission('themes.manage'), themeCtrl.createTheme);
router.put('/themes/:id', requirePermission('themes.manage'), themeCtrl.updateTheme);
router.post('/themes/:id/toggle', requirePermission('themes.manage'), themeCtrl.toggleTheme);
router.delete('/themes/:id', requirePermission('themes.manage'), themeCtrl.deleteTheme);

module.exports = router;
