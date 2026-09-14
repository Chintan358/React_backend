// models/Cart.js
// Each user has exactly ONE cart document containing multiple item sub-documents.

const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    default: 1,
  },
  price: {
    // price captured at the time item was added (price per unit)
    type: Number,
    required: true,
  },
});

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // one cart per user
    },
    items: [cartItemSchema],
    total: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Recalculate total whenever the cart is saved
cartSchema.methods.recalculateTotal = function recalculateTotal() {
  this.total = this.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return this.total;
};

module.exports = mongoose.model('Cart', cartSchema);
