// controllers/orderController.js

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { getPagination, buildPaginationMeta } = require('../utils/paginate');
const { calculateOrderTotals, deductStockForItems, restoreStockForItems } = require('../services/orderService');
const { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS } = require('../constants');

// @desc    Create a new order from the user's current cart
// @route   POST /api/orders
// @access  Private/User
exports.createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product', 'name');
  if (!cart || cart.items.length === 0) {
    throw new ApiError('Your cart is empty. Add items before placing an order.', 400);
  }

  // Validate stock & deduct it BEFORE creating the order (fails fast if unavailable)
  await deductStockForItems(cart.items);

  const orderProducts = cart.items.map((item) => ({
    product: item.product._id,
    name: item.product.name,
    quantity: item.quantity,
    price: item.price,
  }));

  const { subtotal, tax, shippingCharge, grandTotal } = calculateOrderTotals(cart.items);

  const order = await Order.create({
    user: req.user._id,
    products: orderProducts,
    subtotal,
    tax,
    shippingCharge,
    grandTotal,
    shippingAddress,
    paymentMethod,
    // COD orders are "pending" payment until delivery; Razorpay orders wait for verify-payment step
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.PENDING,
  });

  // Clear the cart now that the order has been placed
  cart.items = [];
  cart.total = 0;
  await cart.save();

  return sendSuccess(res, 'Order placed successfully', { order }, 201);
});

// @desc    Get logged-in user's own orders
// @route   GET /api/orders/my-orders
// @access  Private/User
exports.getMyOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const filter = { user: req.user._id };

  const [orders, totalItems] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  return sendSuccess(res, 'Orders fetched successfully', {
    orders,
    pagination: buildPaginationMeta(totalItems, page, limit),
  });
});

// @desc    Get a single order's details (owner or admin only)
// @route   GET /api/orders/:id
// @access  Private
exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new ApiError('Order not found', 404);

  // A regular user may only view their own order; admin can view any
  if (req.user.role !== 'admin' && order.user._id.toString() !== req.user._id.toString()) {
    throw new ApiError('You are not authorized to view this order', 403);
  }

  return sendSuccess(res, 'Order fetched successfully', { order });
});

// @desc    Cancel an order (only if not yet shipped/delivered)
// @route   PUT /api/orders/:id/cancel
// @access  Private/User
exports.cancelOrder = asyncHandler(async (req, res) => {
  const { cancelReason } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError('Order not found', 404);

  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError('You are not authorized to cancel this order', 403);
  }

  if ([ORDER_STATUS.SHIPPED, ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED].includes(order.orderStatus)) {
    throw new ApiError(`Order cannot be cancelled once it is "${order.orderStatus}"`, 400);
  }

  // Restore product stock since the order is being cancelled
  await restoreStockForItems(order.products.map((p) => ({ product: p.product, quantity: p.quantity })));

  order.orderStatus = ORDER_STATUS.CANCELLED;
  order.cancelReason = cancelReason || 'Cancelled by customer';
  await order.save();

  return sendSuccess(res, 'Order cancelled successfully', { order });
});

// @desc    Admin: Get all orders (with filters + pagination)
// @route   GET /api/admin/orders
// @access  Private/Admin
exports.getAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { orderStatus, paymentStatus } = req.query;

  const filter = {};
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  const [orders, totalItems] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return sendSuccess(res, 'All orders fetched successfully', {
    orders,
    pagination: buildPaginationMeta(totalItems, page, limit),
  });
});

// @desc    Admin: Update order status (e.g. mark as shipped/delivered)
// @route   PUT /api/admin/orders/:id/status
// @access  Private/Admin
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError('Order not found', 404);

  if (order.orderStatus === ORDER_STATUS.CANCELLED) {
    throw new ApiError('Cannot update status of a cancelled order', 400);
  }

  order.orderStatus = orderStatus;

  // Mark COD orders as paid automatically once delivered
  if (orderStatus === ORDER_STATUS.DELIVERED && order.paymentMethod === PAYMENT_METHOD.COD) {
    order.paymentStatus = PAYMENT_STATUS.PAID;
  }

  await order.save();

  return sendSuccess(res, 'Order status updated successfully', { order });
});
