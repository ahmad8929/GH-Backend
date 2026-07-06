require('dotenv').config();
const { sequelize } = require('../config/database');
const { Theme } = require('../models/index');

const THEMES = [
  {
    name: 'Default Blue',
    primaryColor: '#1e56a0',
    secondaryColor: '#2f74c0',
    backgroundColor: '#f6f6f6',
    textColor: '#5c6f88',
    headingColor: '#163172',
    buttonBackground: '#1e56a0',
    buttonText: '#ffffff',
    borderColor: '#d6e4f0',
    navbarColor: '#f6f6f6',
    footerColor: '#163172',
    sortOrder: 1,
  },
  {
    name: 'Sunset Orange',
    primaryColor: '#e85d2c',
    secondaryColor: '#f2994a',
    backgroundColor: '#fff8f2',
    textColor: '#7a5240',
    headingColor: '#7a3b12',
    buttonBackground: '#e85d2c',
    buttonText: '#ffffff',
    borderColor: '#ffd9bd',
    navbarColor: '#fff3e8',
    footerColor: '#7a3b12',
    sortOrder: 2,
  },
  {
    name: 'Forest Green',
    primaryColor: '#2f8f5b',
    secondaryColor: '#4caf7d',
    backgroundColor: '#f3faf6',
    textColor: '#4a6b5a',
    headingColor: '#1e4d34',
    buttonBackground: '#2f8f5b',
    buttonText: '#ffffff',
    borderColor: '#c9e8d7',
    navbarColor: '#eaf7f0',
    footerColor: '#1e4d34',
    sortOrder: 3,
  },
];

const seed = async () => {
  await sequelize.authenticate();
  for (const theme of THEMES) {
    await Theme.upsert({ ...theme, isActive: true });
    console.log(`✓ ${theme.name}`);
  }
  await sequelize.close();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
