// validators/paymentValidator.js

const { body } = require('express-validator');

const createRazorpayOrderValidator = [
  body('orderId').isMongoId().withMessage('A valid internal order id is required'),
];

const verifyPaymentValidator = [
  body('razorpay_order_id').notEmpty().withMessage('razorpay_order_id is required'),
  body('razorpay_payment_id').notEmpty().withMessage('razorpay_payment_id is required'),
  body('razorpay_signature').notEmpty().withMessage('razorpay_signature is required'),
  body('orderId').isMongoId().withMessage('A valid internal order id is required'),
];

module.exports = { createRazorpayOrderValidator, verifyPaymentValidator };
