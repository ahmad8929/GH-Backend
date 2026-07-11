const User = require('./User');
const OTP = require('./OTP');
const AdminRole = require('./AdminRole');
const AdminStaff = require('./AdminStaff');
const School = require('./School');
const Category = require('./Category');
const Listing = require('./Listing');
const Favorite = require('./Favorite');
const Order = require('./Order');
const Coupon = require('./Coupon');
const Report = require('./Report');
const Banner = require('./Banner');
const Announcement = require('./Announcement');
const Donation = require('./Donation');
const DeliveryAgent = require('./DeliveryAgent');
const Notification = require('./Notification');
const Profile = require('./Profile');
const CartItem = require('./CartItem');
const OrderItem = require('./OrderItem');
const SellbackRequest = require('./SellbackRequest');
const BlogPost = require('./BlogPost');
const CustomNotebookTemplate = require('./CustomNotebookTemplate');
const CustomNotebookOrder = require('./CustomNotebookOrder');
const DeviceToken = require('./DeviceToken');
const AdPlan = require('./AdPlan');
const AdSubscription = require('./AdSubscription');
const Theme = require('./Theme');

// --- Associations ---

// Admin RBAC
AdminStaff.belongsTo(User, { foreignKey: 'userId', as: 'user' });
AdminStaff.belongsTo(AdminRole, { foreignKey: 'roleId', as: 'role' });
AdminRole.hasMany(AdminStaff, { foreignKey: 'roleId', as: 'staffMembers' });
User.hasOne(AdminStaff, { foreignKey: 'userId', as: 'adminStaff' });

// School
User.belongsTo(School, { foreignKey: 'schoolId', as: 'school' });
School.hasMany(User, { foreignKey: 'schoolId', as: 'students' });

// User — Profile
User.hasOne(Profile, { foreignKey: 'userId', as: 'profile', onDelete: 'CASCADE' });
Profile.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Listings
Listing.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });
Listing.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Listing.belongsTo(School, { foreignKey: 'schoolId', as: 'school' });
User.hasMany(Listing, { foreignKey: 'sellerId', as: 'listings' });

// Favorites
Favorite.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Favorite.belongsTo(Listing, { foreignKey: 'listingId', as: 'listing' });
User.hasMany(Favorite, { foreignKey: 'userId', as: 'favorites' });

// Cart
CartItem.belongsTo(User, { foreignKey: 'userId', as: 'user' });
CartItem.belongsTo(Listing, { foreignKey: 'listingId', as: 'listing' });
User.hasMany(CartItem, { foreignKey: 'userId', as: 'cartItems' });

// Orders
Order.belongsTo(User, { foreignKey: 'buyerId', as: 'buyer' });
Order.belongsTo(Coupon, { foreignKey: 'couponId', as: 'coupon' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
OrderItem.belongsTo(Listing, { foreignKey: 'listingId', as: 'listing' });
OrderItem.belongsTo(User, { foreignKey: 'sellerId', as: 'seller' });
OrderItem.belongsTo(DeliveryAgent, { foreignKey: 'deliveryAgentId', as: 'deliveryAgent' });

// Delivery Agent
DeliveryAgent.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasOne(DeliveryAgent, { foreignKey: 'userId', as: 'deliveryProfile' });

// Reports
Report.belongsTo(User, { foreignKey: 'reporterId', as: 'reporter' });
Report.belongsTo(Listing, { foreignKey: 'listingId', as: 'listing' });

// Donations
Donation.belongsTo(User, { foreignKey: 'donorId', as: 'donor' });
Donation.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

// Notifications
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Device tokens (push notifications)
DeviceToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(DeviceToken, { foreignKey: 'userId', as: 'deviceTokens' });

// Sell/Donate intake
SellbackRequest.belongsTo(User, { foreignKey: 'userId', as: 'requester' });
SellbackRequest.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
SellbackRequest.belongsTo(Listing, { foreignKey: 'resultListingId', as: 'resultListing' });
User.hasMany(SellbackRequest, { foreignKey: 'userId', as: 'sellbackRequests' });

// Custom notebook made-to-order intake
CustomNotebookOrder.belongsTo(User, { foreignKey: 'userId', as: 'customer' });
CustomNotebookOrder.belongsTo(CustomNotebookTemplate, { foreignKey: 'templateId', as: 'template' });
User.hasMany(CustomNotebookOrder, { foreignKey: 'userId', as: 'notebookOrders' });

// Ad plans
AdSubscription.belongsTo(User, { foreignKey: 'userId', as: 'user' });
AdSubscription.belongsTo(AdPlan, { foreignKey: 'planId', as: 'plan' });
AdPlan.hasMany(AdSubscription, { foreignKey: 'planId', as: 'subscriptions' });
User.hasMany(AdSubscription, { foreignKey: 'userId', as: 'adSubscriptions' });

// Ads (Banner doubles as the ad creative — see Banner.js comment)
Banner.belongsTo(User, { foreignKey: 'userId', as: 'advertiser' });
Banner.belongsTo(AdSubscription, { foreignKey: 'subscriptionId', as: 'subscription' });
AdSubscription.hasOne(Banner, { foreignKey: 'subscriptionId', as: 'ad' });

// Themes (per-user preference, stored on Profile)
Profile.belongsTo(Theme, { foreignKey: 'selectedThemeId', as: 'theme' });
Theme.hasMany(Profile, { foreignKey: 'selectedThemeId', as: 'profiles' });

module.exports = {
  User, OTP, AdminRole, AdminStaff, School, Category,
  Listing, Favorite, Order, Coupon, Report, Banner,
  Announcement, Donation, DeliveryAgent, Notification, Profile,
  CartItem, OrderItem, SellbackRequest,
  BlogPost, CustomNotebookTemplate, CustomNotebookOrder, DeviceToken,
  AdPlan, AdSubscription, Theme,
};
