// routes/cartRoutes.js
// All cart routes require a logged-in user (role does not matter, but typically 'user')

const express = require('express');
const router = express.Router();

const cartController = require('../controllers/cartController');
const protect = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const {
  addToCartValidator,
  updateCartItemValidator,
  cartItemIdValidator,
} = require('../validators/cartValidator');

router.use(protect); // every route below requires authentication

router.get('/', cartController.getCart);
router.post('/', addToCartValidator, validateRequest, cartController.addToCart);
router.put('/:itemId', updateCartItemValidator, validateRequest, cartController.updateCartItem);
router.delete('/:itemId', cartItemIdValidator, validateRequest, cartController.removeCartItem);
router.delete('/', cartController.clearCart);

module.exports = router;
