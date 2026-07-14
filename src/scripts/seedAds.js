/**
 * Seeds the home ad carousel (placement `home_top`).
 *
 * Two kinds of creative live in the same rotation:
 *   - House ads (ours). Their `link` is an in-app route ("/sell", "/notebook")
 *     rather than an http(s) URL. The app routes those internally and labels
 *     them "FROM GYAN HUB" instead of "SPONSORED" — see AdBanner in
 *     `GH-App/lib/shared/widgets/ad_banner.dart`.
 *   - Paid/third-party ads, which carry an external https link.
 *
 * The creatives are Cloudinary-hosted (generated to match the app's palette).
 *
 * Usage:
 *   node src/scripts/seedAds.js           # add any missing ads (idempotent)
 *   node src/scripts/seedAds.js --reset   # also re-point image/link of existing ones
 */
require('dotenv').config();
const { sequelize } = require('../config/database');
const { Banner } = require('../models/index');

const CDN = 'https://res.cloudinary.com/dd3matiqk/image/upload/gyanhub/ads';

const ADS = [
  // --- Our own promos ---
  {
    title: 'Sell your old books',
    image: `${CDN}/house_sellback.png`,
    link: '/sell',
    sortOrder: 1,
    businessName: 'Gyan Hub',
    description: 'House ad — drives sellback submissions.',
  },
  {
    title: 'Design your own notebook',
    image: `${CDN}/house_notebook.png`,
    link: '/notebook',
    sortOrder: 2,
    businessName: 'Gyan Hub',
    description: 'House ad — drives the custom notebook builder.',
  },
  // --- Third-party advertisers ---
  {
    title: 'Vidya Career Classes',
    image: `${CDN}/ad_vidya_classes.png`,
    link: 'https://example.com/vidya-career-classes',
    sortOrder: 3,
    businessName: 'Vidya Career Classes',
    description: 'IIT-JEE / NEET / Foundation coaching.',
  },
  {
    title: 'Campus Stationery Mart',
    image: `${CDN}/ad_campus_stationery.png`,
    link: 'https://example.com/campus-stationery-mart',
    sortOrder: 4,
    businessName: 'Campus Stationery Mart',
    description: 'Back-to-school stationery sale.',
  },
];

const run = async () => {
  const reset = process.argv.includes('--reset');
  await sequelize.authenticate();

  for (const ad of ADS) {
    const [row, created] = await Banner.findOrCreate({
      where: { title: ad.title, position: 'home_top' },
      defaults: {
        ...ad,
        position: 'home_top',
        isActive: true,
        status: 'approved',
        targetRole: 'all',
      },
    });

    if (created) {
      console.log(`  + created  ${ad.title}`);
    } else if (reset) {
      await row.update({ image: ad.image, link: ad.link, sortOrder: ad.sortOrder, isActive: true, status: 'approved' });
      console.log(`  ~ updated  ${ad.title}`);
    } else {
      console.log(`  = exists   ${ad.title} (use --reset to re-point it)`);
    }
  }

  const live = await Banner.count({
    where: { position: 'home_top', isActive: true, status: 'approved' },
  });
  console.log(`\nhome_top now serves ${live} ad(s).`);

  await sequelize.close();
};

run().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
