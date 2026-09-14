// models/Category.js

const mongoose = require('mongoose');
const { CATEGORY_STATUS } = require('../constants');

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      maxlength: [100, 'Category name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    image: { type: String, default: '' },
    description: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: [CATEGORY_STATUS.ACTIVE, CATEGORY_STATUS.INACTIVE],
      default: CATEGORY_STATUS.ACTIVE,
    },
    // Soft delete flag - deleted categories are hidden but not removed from DB
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Only ever query non-deleted categories by default in controllers
categorySchema.index({ name: 'text' });

module.exports = mongoose.model('Category', categorySchema);
