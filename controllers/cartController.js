// controllers/cartController.js

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Helper: fetch (or lazily create) the logged-in user's cart
const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

// @desc    Get the logged-in user's cart
// @route   GET /api/cart
// @access  Private/User
exports.getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate(
    'items.product',
    'name thumbnail price discountPrice stock status'
  );

  if (!cart) {
    return sendSuccess(res, 'Cart is empty', { cart: { items: [], total: 0 } });
  }

  return sendSuccess(res, 'Cart fetched successfully', { cart });
});

// @desc    Add an item to the cart (or increase quantity if it already exists)
// @route   POST /api/cart
// @access  Private/User
exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  const product = await Product.findOne({ _id: productId, isDeleted: false, status: 'active' });
  if (!product) throw new ApiError('Product not found or unavailable', 404);

  if (product.stock < quantity) {
    throw new ApiError(`Only ${product.stock} unit(s) of "${product.name}" available`, 400);
  }

  const cart = await getOrCreateCart(req.user._id);

  const existingItem = cart.items.find((item) => item.product.toString() === productId);
  const effectivePrice = product.discountPrice || product.price;

  if (existingItem) {
    existingItem.quantity += Number(quantity);
    existingItem.price = effectivePrice; // keep price in sync with current product price
  } else {
    cart.items.push({ product: productId, quantity, price: effectivePrice });
  }

  cart.recalculateTotal();
  await cart.save();

  return sendSuccess(res, 'Item added to cart successfully', { cart }, 201);
});

// @desc    Update quantity of a specific cart item
// @route   PUT /api/cart/:itemId
// @access  Private/User
exports.updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError('Cart not found', 404);

  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError('Cart item not found', 404);

  const product = await Product.findById(item.product);
  if (product && product.stock < quantity) {
    throw new ApiError(`Only ${product.stock} unit(s) of "${product.name}" available`, 400);
  }

  item.quantity = quantity;
  cart.recalculateTotal();
  await cart.save();

  return sendSuccess(res, 'Cart item updated successfully', { cart });
});

// @desc    Remove a single item from the cart
// @route   DELETE /api/cart/:itemId
// @access  Private/User
exports.removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError('Cart not found', 404);

  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError('Cart item not found', 404);

  item.deleteOne();
  cart.recalculateTotal();
  await cart.save();

  return sendSuccess(res, 'Item removed from cart successfully', { cart });
});

// @desc    Clear the entire cart
// @route   DELETE /api/cart
// @access  Private/User
exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError('Cart not found', 404);

  cart.items = [];
  cart.total = 0;
  await cart.save();

  return sendSuccess(res, 'Cart cleared successfully', { cart });
});
