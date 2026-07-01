require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');
const { User, AdminRole, AdminStaff } = require('../models/index');

const DEMO_PASSWORD = 'Demo@12345';

const ROLES = [
  {
    name: 'Analytics Manager',
    description: 'Read-only visibility into platform metrics and the dashboard.',
    permissions: ['dashboard.view', 'analytics.view'],
    demoEmail: 'analytics.manager@gyanhub.com',
    demoName: 'Analytics Manager (Demo)',
  },
  {
    name: 'Product Manager',
    description: 'Creates and curates listings on behalf of the platform.',
    permissions: ['dashboard.view', 'listings.view', 'listings.create', 'listings.approve', 'listings.feature', 'categories.view', 'categories.manage'],
    demoEmail: 'product.manager@gyanhub.com',
    demoName: 'Product Manager (Demo)',
  },
  {
    name: 'Order Manager',
    description: 'Runs the order fulfillment desk — status updates and delivery assignment.',
    permissions: ['dashboard.view', 'orders.view', 'orders.manage', 'delivery.view', 'delivery.manage', 'coupons.view'],
    demoEmail: 'order.manager@gyanhub.com',
    demoName: 'Order Manager (Demo)',
  },
  {
    name: 'Support Agent',
    description: 'Handles user complaints and flagged content without full admin power.',
    permissions: ['dashboard.view', 'users.view', 'reports.view', 'reports.manage'],
    demoEmail: 'support.agent@gyanhub.com',
    demoName: 'Support Agent (Demo)',
  },
  {
    name: 'Content Moderator',
    description: 'Trust & safety — listing moderation, reports, banners and announcements.',
    permissions: ['dashboard.view', 'listings.view', 'listings.approve', 'listings.delete', 'reports.view', 'reports.manage', 'banners.manage', 'announcements.manage'],
    demoEmail: 'content.moderator@gyanhub.com',
    demoName: 'Content Moderator (Demo)',
  },
];

const seed = async () => {
  await sequelize.authenticate();
  const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);

  for (const def of ROLES) {
    const [role] = await AdminRole.upsert(
      { name: def.name, description: def.description, permissions: def.permissions, isActive: true },
      { returning: true }
    );

    let user = await User.findOne({ where: { email: def.demoEmail } });
    if (!user) {
      user = await User.create({ name: def.demoName, email: def.demoEmail, password: hashedPassword, userType: 'admin_staff', isEmailVerified: true });
    } else {
      await user.update({ userType: 'admin_staff' });
    }

    await AdminStaff.upsert({ userId: user.id, roleId: role.id, isActive: true });
    console.log(`✓ ${def.name} — ${def.demoEmail}`);
  }

  console.log(`\nAll demo accounts use password: ${DEMO_PASSWORD}`);
  await sequelize.close();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
