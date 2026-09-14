// services/paymentService.js
// Wraps all Razorpay-related logic (creating orders, verifying signatures).

const crypto = require('crypto');
const razorpayInstance = require('../config/razorpay');
const ApiError = require('../utils/ApiError');

/**
 * Creates a Razorpay Order. Amount must be in the smallest currency unit
 * (e.g. paise for INR), so we multiply rupees by 100.
 */
const createRazorpayOrder = async ({ amount, currency = 'INR', receipt }) => {
  const options = {
    amount: Math.round(amount * 100),
    currency,
    receipt,
  };

  try {
    const razorpayOrder = await razorpayInstance.orders.create(options);
    return razorpayOrder;
  } catch (error) {
    throw new ApiError('Failed to create Razorpay order', 502, [error.message]);
  }
};

/**
 * Verifies the payment signature returned by Razorpay checkout on the frontend.
 * This is CRITICAL for security - never trust the frontend telling you "payment succeeded"
 * without verifying this HMAC signature server-side.
 */
const verifyRazorpaySignature = ({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
  const generatedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  return generatedSignature === razorpay_signature;
};

module.exports = { createRazorpayOrder, verifyRazorpaySignature };
