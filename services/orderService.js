// services/orderService.js
// Business logic for calculating order totals and handling stock deduction.
// Keeping this out of the controller makes it reusable and easy to unit test.

const { TAX_PERCENTAGE, FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_CHARGE } = require('../constants');
const ApiError = require('../utils/ApiError');
const Product = require('../models/Product');

/**
 * Takes cart items (with product + quantity + price) and calculates
 * subtotal, tax, shipping charge, and grand total.
 */
const calculateOrderTotals = (items) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Number(((subtotal * TAX_PERCENTAGE) / 100).toFixed(2));
  const shippingCharge = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_CHARGE;
  const grandTotal = Number((subtotal + tax + shippingCharge).toFixed(2));

  return { subtotal, tax, shippingCharge, grandTotal };
};

/**
 * Validates that every cart item still has enough stock, then decrements it.
 * Uses a simple sequential loop (fine for a moderate cart size);
 * for very high-concurrency systems this would use DB transactions.
 */
const deductStockForItems = async (items) => {
  for (const item of items) {
    // eslint-disable-next-line no-await-in-loop
    const product = await Product.findById(item.product);

    if (!product) {
      throw new ApiError(`Product not found: ${item.product}`, 404);
    }
    if (product.stock < item.quantity) {
      throw new ApiError(`Insufficient stock for "${product.name}". Only ${product.stock} left.`, 400);
    }

    product.stock -= item.quantity;
    // eslint-disable-next-line no-await-in-loop
    await product.save();
  }
};

/**
 * Restores stock when an order is cancelled.
 */
const restoreStockForItems = async (items) => {
  for (const item of items) {
    // eslint-disable-next-line no-await-in-loop
    await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
  }
};

module.exports = { calculateOrderTotals, deductStockForItems, restoreStockForItems };
