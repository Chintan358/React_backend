// validators/cartValidator.js

const { body, param } = require('express-validator');

const addToCartValidator = [
  body('productId').isMongoId().withMessage('A valid product id is required'),
  body('quantity')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
];

const updateCartItemValidator = [
  param('itemId').isMongoId().withMessage('Invalid cart item id'),
  body('quantity')
    .notEmpty()
    .withMessage('Quantity is required')
    .isInt({ min: 1 })
    .withMessage('Quantity must be at least 1'),
];

const cartItemIdValidator = [param('itemId').isMongoId().withMessage('Invalid cart item id')];

module.exports = { addToCartValidator, updateCartItemValidator, cartItemIdValidator };
