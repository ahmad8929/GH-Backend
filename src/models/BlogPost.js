const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const BlogPost = sequelize.define('BlogPost', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  slug: { type: DataTypes.STRING, allowNull: false, unique: true },
  title: { type: DataTypes.STRING, allowNull: false },
  cover: { type: DataTypes.STRING, allowNull: true },
  excerpt: { type: DataTypes.TEXT, allowNull: true },
  contentHtml: { type: DataTypes.TEXT, allowNull: true },
  author: { type: DataTypes.STRING, allowNull: true },
  status: {
    type: DataTypes.ENUM('draft', 'published'),
    defaultValue: 'draft',
  },
  publishedAt: { type: DataTypes.DATE, allowNull: true },
  createdBy: { type: DataTypes.UUID, allowNull: true },
}, {
  tableName: 'blog_posts',
  timestamps: true,
});

module.exports = BlogPost;
