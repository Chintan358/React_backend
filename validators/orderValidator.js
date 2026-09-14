// validators/orderValidator.js

const { body, param } = require('express-validator');
const { ORDER_STATUS, PAYMENT_METHOD } = require('../constants');

const createOrderValidator = [
  body('shippingAddress.fullName').trim().notEmpty().withMessage('Full name is required'),
  body('shippingAddress.phone')
    .matches(/^[0-9]{10}$/)
    .withMessage('A valid 10-digit phone number is required'),
  body('shippingAddress.address').trim().notEmpty().withMessage('Address is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('State is required'),
  body('shippingAddress.country').trim().notEmpty().withMessage('Country is required'),
  body('shippingAddress.pincode').trim().notEmpty().withMessage('Pincode is required'),
  body('paymentMethod')
    .isIn(Object.values(PAYMENT_METHOD))
    .withMessage(`Payment method must be one of: ${Object.values(PAYMENT_METHOD).join(', ')}`),
];

const orderIdValidator = [param('id').isMongoId().withMessage('Invalid order id')];

const updateOrderStatusValidator = [
  param('id').isMongoId().withMessage('Invalid order id'),
  body('orderStatus')
    .isIn(Object.values(ORDER_STATUS))
    .withMessage(`Order status must be one of: ${Object.values(ORDER_STATUS).join(', ')}`),
];

const cancelOrderValidator = [
  param('id').isMongoId().withMessage('Invalid order id'),
  body('cancelReason').optional().trim(),
];

module.exports = {
  createOrderValidator,
  orderIdValidator,
  updateOrderStatusValidator,
  cancelOrderValidator,
};
