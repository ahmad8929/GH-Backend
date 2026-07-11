/**
 * Seeds a category-appropriate image onto every listing that has none.
 *
 * Mirrors the fallback logic the Flutter app uses in
 * `GH-App/lib/shared/widgets/listing_image.dart`, but writes the URL into the
 * database so the image shows everywhere (app + web) instead of only as a
 * client-side placeholder.
 *
 * Usage:
 *   node src/scripts/seedListingImages.js          # only fills empty listings
 *   node src/scripts/seedListingImages.js --force  # overwrites every listing
 *
 * The images are stable, CDN-hosted, free-license Unsplash photos — the same
 * ones bundled in the app. Swap them for your own Cloudinary uploads later if
 * you want fully branded product shots.
 */
require('dotenv').config();
const { sequelize } = require('../config/database');
const { Listing, Category } = require('../models/index');

const IMG = {
  books: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=800&q=80',
  notebook: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=800&q=80',
  stationery: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80',
  art: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80',
  atlas: 'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?w=800&q=80',
  uniform: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=800&q=80',
};

// Leading word-boundary match so "Colors"/"Notebooks" hit but "Martin" does
// not match "art".
const has = (haystack, keys) =>
  keys.some((k) => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(haystack));

function pickImage(listing) {
  const haystack = [
    listing.title,
    listing.subject || '',
    listing.category ? listing.category.name : '',
    listing.category ? listing.category.slug : '',
  ]
    .join(' ')
    .toLowerCase();

  if (has(haystack, ['atlas', 'geography', 'map', 'globe'])) return IMG.atlas;
  if (has(haystack, ['art', 'paint', 'brush', 'colour', 'color', 'crayon'])) return IMG.art;
  if (has(haystack, ['notebook', 'diary', 'journal'])) return IMG.notebook;
  if (has(haystack, ['uniform', 'blazer', 'pinafore', 'tunic', 'shirt', 'skirt'])) return IMG.uniform;
  if (has(haystack, ['geometry', 'pencil', 'eraser', 'sharpener', 'compass', 'ruler', 'stationery', 'stationary'])) {
    return IMG.stationery;
  }

  const slug = ((listing.category && listing.category.slug) || '').toLowerCase();
  if (slug.includes('uniform')) return IMG.uniform;
  if (slug.includes('notebook')) return IMG.notebook;
  if (slug.includes('stationery')) return IMG.stationery;

  return IMG.books;
}

const seed = async () => {
  const force = process.argv.includes('--force');
  await sequelize.authenticate();

  const listings = await Listing.findAll({
    include: [{ model: Category, as: 'category' }],
  });

  let updated = 0;
  let skipped = 0;
  for (const listing of listings) {
    const hasImage = Array.isArray(listing.images) && listing.images.length > 0;
    if (hasImage && !force) {
      skipped += 1;
      continue;
    }
    const url = pickImage(listing);
    listing.images = [url];
    await listing.save();
    updated += 1;
    console.log(`✓ ${listing.title}  ->  ${url.split('/').pop().split('?')[0]}`);
  }

  console.log(`\nDone. ${updated} updated, ${skipped} left untouched (already had images).`);
  await sequelize.close();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
