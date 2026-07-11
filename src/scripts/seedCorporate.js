/**
 * Seeds the Corporate bulk catalog: a `corporate` Category plus first-party
 * bulk listings (pens, pencils, notebooks, custom-print items) with MOQs and
 * quantity price tiers.
 *
 * Idempotent: category is find-or-create by slug; listings are find-or-create
 * by (title, corporate category), so re-running updates nothing destructive.
 *
 * Usage: node src/scripts/seedCorporate.js
 * Requires the bulk columns (isBulk/moq/stock/priceTiers) — start the server
 * once with DB_SYNC_ALTER=true first, or run this after that sync.
 */
require('dotenv').config();
const { sequelize } = require('../config/database');
const { Category, Listing } = require('../models/index');
const { getFirstPartySeller } = require('../utils/firstParty');

const IMG = {
  pens: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800&q=80',
  pencils: 'https://images.unsplash.com/photo-1522111608460-24ae1d2f9c22?w=800&q=80',
  notebooks: 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=800&q=80',
  markers: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&q=80',
  erasers: 'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&q=80',
  bags: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
};

const PRODUCTS = [
  {
    title: 'Ball Pens — Blue (bulk)',
    description: 'Smooth-writing 0.7mm blue ball pens. Ideal for schools, offices and events. Ships in boxes of 50.',
    price: '6.00', moq: 100, stock: 20000, image: IMG.pens, subject: 'Pens',
    priceTiers: [
      { minQty: 100, unitPrice: '6.00' },
      { minQty: 500, unitPrice: '5.00' },
      { minQty: 1000, unitPrice: '4.20' },
    ],
  },
  {
    title: 'HB Pencils (bulk)',
    description: 'Classic HB graphite pencils, pre-sharpened. Perfect for exam halls and classrooms.',
    price: '4.50', moq: 100, stock: 30000, image: IMG.pencils, subject: 'Pencils',
    priceTiers: [
      { minQty: 100, unitPrice: '4.50' },
      { minQty: 500, unitPrice: '3.80' },
      { minQty: 1000, unitPrice: '3.20' },
    ],
  },
  {
    title: 'Exercise Notebooks 120pg (bulk)',
    description: 'Single-line 120-page notebooks with durable covers. Custom school branding available on request.',
    price: '38.00', moq: 50, stock: 8000, image: IMG.notebooks, subject: 'Notebooks',
    priceTiers: [
      { minQty: 50, unitPrice: '38.00' },
      { minQty: 200, unitPrice: '34.00' },
      { minQty: 500, unitPrice: '30.00' },
    ],
  },
  {
    title: 'Whiteboard Markers — Assorted (bulk)',
    description: 'Low-odour dry-erase markers in black, blue, red and green.',
    price: '22.00', moq: 50, stock: 5000, image: IMG.markers, subject: 'Markers',
    priceTiers: [
      { minQty: 50, unitPrice: '22.00' },
      { minQty: 200, unitPrice: '19.00' },
      { minQty: 500, unitPrice: '16.50' },
    ],
  },
  {
    title: 'Dust-free Erasers (bulk)',
    description: 'Soft dust-free erasers that won’t tear pages.',
    price: '3.50', moq: 100, stock: 15000, image: IMG.erasers, subject: 'Erasers',
    priceTiers: [
      { minQty: 100, unitPrice: '3.50' },
      { minQty: 500, unitPrice: '3.00' },
      { minQty: 1000, unitPrice: '2.50' },
    ],
  },
  {
    title: 'Custom-print Drawstring Bags (bulk)',
    description: 'Lightweight drawstring bags printed with your school or company logo. Send artwork after ordering.',
    price: '95.00', moq: 50, stock: 3000, image: IMG.bags, subject: 'Custom items',
    priceTiers: [
      { minQty: 50, unitPrice: '95.00' },
      { minQty: 200, unitPrice: '85.00' },
      { minQty: 500, unitPrice: '75.00' },
    ],
  },
];

const seed = async () => {
  await sequelize.authenticate();

  const [category] = await Category.findOrCreate({
    where: { slug: 'corporate' },
    defaults: {
      name: 'Corporate',
      slug: 'corporate',
      icon: '🏢',
      description: 'Bulk ordering for schools, offices and events — pens, pencils, notebooks and custom-branded items.',
      sortOrder: 60,
      isActive: true,
    },
  });
  console.log(`✓ Category "Corporate" (${category.id})`);

  const sellerId = await getFirstPartySeller();

  for (const product of PRODUCTS) {
    const [listing, created] = await Listing.findOrCreate({
      where: { title: product.title, categoryId: category.id },
      defaults: {
        sellerId,
        title: product.title,
        description: product.description,
        price: product.price,
        condition: 'new',
        listingType: 'sale',
        status: 'approved',
        categoryId: category.id,
        subject: product.subject,
        grade: 'Bulk',
        images: [product.image],
        city: 'Pune',
        isBulk: true,
        moq: product.moq,
        stock: product.stock,
        priceTiers: product.priceTiers,
      },
    });
    console.log(`${created ? '✓ created' : '· exists '} ${listing.title}`);
  }

  await sequelize.close();
  console.log('\nDone.');
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
