require('dotenv').config();
const { sequelize } = require('../config/database');

// Additive-only: appends new allowed values to the existing Postgres enum
// backing Banner.position. Never removes/renames existing values, so it's
// safe to run against a live table with existing rows. Idempotent — safe to
// re-run (ADD VALUE IF NOT EXISTS, Postgres 12+).
const NEW_VALUES = ['listing_detail', 'cart', 'order_success', 'account'];

const run = async () => {
  await sequelize.authenticate();

  const [[{ typname } = {}]] = await sequelize.query(`
    SELECT t.typname
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    JOIN information_schema.columns c ON c.udt_name = t.typname
    WHERE c.table_name = 'banners' AND c.column_name = 'position'
    LIMIT 1;
  `);

  if (!typname) {
    throw new Error("Could not find the enum type backing banners.position — aborting.");
  }
  console.log(`Found enum type: ${typname}`);

  for (const value of NEW_VALUES) {
    await sequelize.query(`ALTER TYPE "${typname}" ADD VALUE IF NOT EXISTS '${value}';`);
    console.log(`  ✓ ensured value '${value}'`);
  }

  const [rows] = await sequelize.query(`
    SELECT e.enumlabel FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = '${typname}'
    ORDER BY e.enumsortorder;
  `);
  console.log('\nFull enum now:', rows.map((r) => r.enumlabel).join(', '));

  await sequelize.close();
};

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
