/**
 * Seeds the home "Trending Products" row.
 *
 * The row is driven by `Listing.isFeatured` (the app asks for `sort=featured`
 * and keeps the flagged ones), so "seeding" here means promoting existing
 * catalogue items rather than inventing stock that nobody can ship.
 *
 * Only `approved` listings are promoted — a sold or archived item would be
 * flagged but never render, which is exactly the trap the row is in today.
 *
 * Usage:
 *   node src/scripts/seedTrending.js           # promote the listings below
 *   node src/scripts/seedTrending.js --clear   # unfeature everything first
 */
require('dotenv').config();
const { sequelize } = require('../config/database');
const { Listing } = require('../models/index');

const TRENDING = [
  'Classmate Notebooks (Pack of 6)',
  'Geometry Box — Camlin',
];

const run = async () => {
  await sequelize.authenticate();

  if (process.argv.includes('--clear')) {
    const [n] = await Listing.update({ isFeatured: false }, { where: { isFeatured: true } });
    console.log(`  cleared ${n} previously featured listing(s)`);
  }

  for (const title of TRENDING) {
    const listing = await Listing.findOne({ where: { title } });
    if (!listing) {
      console.log(`  ! missing   ${title} — no such listing, skipped`);
      continue;
    }
    if (listing.status !== 'approved') {
      console.log(`  ! ${listing.status.padEnd(8)} ${title} — not approved, skipped`);
      continue;
    }
    if (listing.isFeatured) {
      console.log(`  = already   ${title}`);
      continue;
    }
    await listing.update({ isFeatured: true });
    console.log(`  + featured  ${title}`);
  }

  const live = await Listing.count({ where: { isFeatured: true, status: 'approved' } });
  console.log(`\nTrending Products now shows ${live} item(s).`);

  await sequelize.close();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
