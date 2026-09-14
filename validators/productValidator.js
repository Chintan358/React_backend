// validators/productValidator.js

const { body, param } = require('express-validator');

const createProductValidator = [
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('category').isMongoId().withMessage('A valid category id is required'),
  body('description').trim().notEmpty().withMessage('Product description is required'),
  body('price')
    .notEmpty()
    .withMessage('Price is required')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('discountPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Discount price must be a positive number'),
  body('stock')
    .notEmpty()
    .withMessage('Stock is required')
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer'),
  body('brand').optional().trim(),
];

const updateProductValidator = [
  param('id').isMongoId().withMessage('Invalid product id'),
  body('category').optional().isMongoId().withMessage('A valid category id is required'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('discountPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Discount price must be a positive number'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Stock must be a non-negative integer'),
];

const productIdValidator = [param('id').isMongoId().withMessage('Invalid product id')];

const addReviewValidator = [
  param('id').isMongoId().withMessage('Invalid product id'),
  body('rating')
    .notEmpty()
    .withMessage('Rating is required')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('comment').optional().trim(),
];

module.exports = {
  createProductValidator,
  updateProductValidator,
  productIdValidator,
  addReviewValidator,
};
