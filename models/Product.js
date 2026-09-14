// models/Product.js

const mongoose = require('mongoose');
const { PRODUCT_STATUS } = require('../constants');

// Sub-document schema for product reviews (embedded, not a separate collection)
const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true },
  },
  { timestamps: true }
);

const productSchema = new mongoose.Schema(
  {
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator: function validateDiscount(value) {
          // discountPrice must be less than price if provided
          return value == null || value < this.price;
        },
        message: 'Discount price must be less than the regular price',
      },
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    sku: {
      type: String,
      unique: true,
      sparse: true, // allows multiple docs without sku (null) but unique when present
      trim: true,
    },
    brand: { type: String, trim: true, default: '' },
    images: [{ type: String }], // array of image file paths
    thumbnail: { type: String, default: '' },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    reviews: [reviewSchema],
    status: {
      type: String,
      enum: [PRODUCT_STATUS.ACTIVE, PRODUCT_STATUS.INACTIVE],
      default: PRODUCT_STATUS.ACTIVE,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isDeleted: { type: Boolean, default: false }, // soft delete
  },
  { timestamps: true }
);

// Text index enables $text search across name, description & brand
productSchema.index({ name: 'text', description: 'text', brand: 'text' });
// Compound indexes speed up common filter/sort combinations
productSchema.index({ category: 1, status: 1 });
productSchema.index({ price: 1 });

module.exports = mongoose.model('Product', productSchema);
