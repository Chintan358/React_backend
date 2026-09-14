// controllers/userController.js
// Admin-only user management: list, activate/deactivate, delete users, dashboard stats.

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { getPagination, buildPaginationMeta } = require('../utils/paginate');
const { ROLES, ORDER_STATUS } = require('../constants');

// @desc    Get all users (with pagination + search)
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { search, role } = req.query;

  const filter = { role: ROLES.USER }; // admins manage regular users by default
  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const [users, totalItems] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, 'Users fetched successfully', {
    users: users.map((u) => u.toSafeObject()),
    pagination: buildPaginationMeta(totalItems, page, limit),
  });
});

// @desc    Get a single user by id
// @route   GET /api/admin/users/:id
// @access  Private/Admin
exports.getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError('User not found', 404);

  return sendSuccess(res, 'User fetched successfully', { user: user.toSafeObject() });
});

// @desc    Activate a user account
// @route   PUT /api/admin/users/:id/activate
// @access  Private/Admin
exports.activateUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: true },
    { new: true }
  );
  if (!user) throw new ApiError('User not found', 404);

  return sendSuccess(res, 'User activated successfully', { user: user.toSafeObject() });
});

// @desc    Deactivate a user account
// @route   PUT /api/admin/users/:id/deactivate
// @access  Private/Admin
exports.deactivateUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!user) throw new ApiError('User not found', 404);

  return sendSuccess(res, 'User deactivated successfully', { user: user.toSafeObject() });
});

// @desc    Delete a user permanently
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin
exports.deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError('User not found', 404);

  return sendSuccess(res, 'User deleted successfully', {});
});

// @desc    Admin dashboard summary stats
// @route   GET /api/admin/dashboard
// @access  Private/Admin
exports.getDashboardStats = asyncHandler(async (req, res) => {
  const [totalUsers, totalProducts, totalOrders, pendingOrders, revenueAgg] = await Promise.all([
    User.countDocuments({ role: ROLES.USER }),
    Product.countDocuments({ isDeleted: false }),
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: ORDER_STATUS.PENDING }),
    Order.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, totalRevenue: { $sum: '$grandTotal' } } },
    ]),
  ]);

  const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

  return sendSuccess(res, 'Dashboard stats fetched successfully', {
    totalUsers,
    totalProducts,
    totalOrders,
    pendingOrders,
    totalRevenue,
  });
});
