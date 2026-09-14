// controllers/paymentController.js

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const { createRazorpayOrder, verifyRazorpaySignature } = require('../services/paymentService');
const { PAYMENT_STATUS } = require('../constants');

// @desc    Create a Razorpay order for an existing internal order
// @route   POST /api/payments/create-order
// @access  Private/User
exports.createPaymentOrder = asyncHandler(async (req, res) => {
  const { orderId } = req.body;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError('Order not found', 404);

  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError('You are not authorized to pay for this order', 403);
  }

  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    throw new ApiError('This order has already been paid for', 409);
  }

  const razorpayOrder = await createRazorpayOrder({
    amount: order.grandTotal,
    receipt: `receipt_order_${order._id}`,
  });

  // Save a pending Payment record for audit/tracking purposes
  await Payment.create({
    user: req.user._id,
    order: order._id,
    razorpay_order_id: razorpayOrder.id,
    amount: order.grandTotal,
    currency: razorpayOrder.currency,
    status: PAYMENT_STATUS.PENDING,
  });

  return sendSuccess(res, 'Razorpay order created successfully', {
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    keyId: process.env.RAZORPAY_KEY_ID, // frontend needs this to open Razorpay Checkout
  }, 201);
});

// @desc    Verify Razorpay payment signature after checkout completes on frontend
// @route   POST /api/payments/verify
// @access  Private/User
exports.verifyPayment = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

  const isValid = verifyRazorpaySignature({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  });

  const payment = await Payment.findOne({ razorpay_order_id });
  if (!payment) throw new ApiError('Payment record not found for this Razorpay order', 404);

  if (!isValid) {
    payment.status = PAYMENT_STATUS.FAILED;
    await payment.save();
    throw new ApiError('Payment verification failed. Signature mismatch.', 400);
  }

  // Signature is valid - update Payment record
  payment.razorpay_payment_id = razorpay_payment_id;
  payment.razorpay_signature = razorpay_signature;
  payment.status = PAYMENT_STATUS.PAID;
  await payment.save();

  // Update the linked Order
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError('Order not found', 404);

  order.paymentStatus = PAYMENT_STATUS.PAID;
  order.transactionId = razorpay_payment_id;
  await order.save();

  return sendSuccess(res, 'Payment verified successfully', { order, payment });
});

// @desc    Get all payments for the logged-in user
// @route   GET /api/payments/my-payments
// @access  Private/User
exports.getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id }).sort('-createdAt');
  return sendSuccess(res, 'Payments fetched successfully', { payments });
});

// @desc    Admin: Get all payments
// @route   GET /api/admin/payments
// @access  Private/Admin
exports.getAllPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find()
    .populate('user', 'name email')
    .populate('order', 'grandTotal orderStatus')
    .sort('-createdAt');

  return sendSuccess(res, 'All payments fetched successfully', { payments });
});
