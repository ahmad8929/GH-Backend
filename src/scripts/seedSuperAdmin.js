require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sequelize } = require('../config/database');
const { User } = require('../models/index');

// Dev super-admin credentials — CHANGE THESE FOR PRODUCTION.
const EMAIL = 'superadmin@gyanhub.com';
const PASSWORD = 'SuperAdmin@123';
const NAME = 'Super Admin';

const run = async () => {
  await sequelize.authenticate();

  // Report current admin footprint so we don't clobber anything unknowingly.
  const totalUsers = await User.count();
  const admins = await User.findAll({
    where: { userType: ['super_admin', 'admin_staff'] },
    attributes: ['email', 'userType', 'isActive', 'isBanned'],
    order: [['userType', 'ASC']],
  });
  console.log(`Total users in DB: ${totalUsers}`);
  console.log(`Existing admin accounts (${admins.length}):`);
  admins.forEach((a) => console.log(`  - ${a.email}  [${a.userType}]  active=${a.isActive} banned=${a.isBanned}`));

  const hashed = await bcrypt.hash(PASSWORD, 12);
  let user = await User.findOne({ where: { email: EMAIL } });
  if (user) {
    await user.update({ password: hashed, userType: 'super_admin', isEmailVerified: true, isActive: true, isBanned: false });
    console.log(`\n✓ Updated existing user ${EMAIL} → super_admin (password reset).`);
  } else {
    user = await User.create({ name: NAME, email: EMAIL, password: hashed, userType: 'super_admin', isEmailVerified: true, isActive: true });
    console.log(`\n✓ Created super_admin ${EMAIL}.`);
  }

  console.log('\n==== SUPER ADMIN LOGIN ====');
  console.log(`Email:    ${EMAIL}`);
  console.log(`Password: ${PASSWORD}`);
  console.log('===========================');
  await sequelize.close();
};

run().catch((err) => { console.error('Seed failed:', err.message); process.exit(1); });
