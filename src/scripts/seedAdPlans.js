require('dotenv').config();
const { sequelize } = require('../config/database');
const { AdPlan } = require('../models/index');

const PLANS = [
  {
    name: 'Starter',
    price: 999,
    durationDays: 7,
    description: 'One placement for a week — great for a single listing push.',
    sortOrder: 1,
  },
  {
    name: 'Term Boost',
    price: 2999,
    durationDays: 30,
    description: 'Home + sidebar placements for a whole month.',
    sortOrder: 2,
  },
  {
    name: 'Full Session',
    price: 7999,
    durationDays: 90,
    description: 'Maximum reach across the school season.',
    sortOrder: 3,
  },
];

const seed = async () => {
  await sequelize.authenticate();
  for (const plan of PLANS) {
    await AdPlan.upsert({ ...plan, isActive: true });
    console.log(`✓ ${plan.name} — ₹${plan.price} / ${plan.durationDays} days`);
  }
  await sequelize.close();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
