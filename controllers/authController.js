// controllers/authController.js
// Handles HTTP request/response for all /api/auth routes.
// Actual business logic lives in services/authService.js (keeps controllers thin).

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const authService = require('../services/authService');
const { generateAccessToken } = require('../utils/generateToken');
const { verifyRefreshToken } = require('../utils/generateToken');
const User = require('../models/User');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const user = await authService.registerUser({ name, email, phone, password });

  return sendSuccess(res, 'User registered successfully', { user: user.toSafeObject() }, 201);
});

// @desc    Login user & get tokens
// @route   POST /api/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const { user, accessToken, refreshToken } = await authService.loginUser({ email, password });

  // Refresh token is sent as an httpOnly cookie - safer than storing in localStorage
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return sendSuccess(res, 'Login successful', {
    user: user.toSafeObject(),
    accessToken,
    refreshToken
  });
});

// @desc    Logout user (clears refresh token cookie)
// @route   POST /api/auth/logout
// @access  Private
exports.logout = asyncHandler(async (req, res) => {
  res.clearCookie('refreshToken');
  return sendSuccess(res, 'Logout successful');
});

// @desc    Issue a new access token using the refresh token cookie
// @route   POST /api/auth/refresh-token
// @access  Public (requires valid refresh token cookie)
exports.refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;

  if (!token) {
    throw new ApiError('No refresh token provided. Please log in again.', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (error) {
    throw new ApiError('Invalid or expired refresh token. Please log in again.', 401);
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isActive) {
    throw new ApiError('User not found or deactivated', 401);
  }

  const accessToken = generateAccessToken({ id: user._id, role: user.role });

  return sendSuccess(res, 'Access token refreshed', { accessToken });
});

// @desc    Request a password reset email
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  await authService.forgotPassword(email);

  // Always return the same message whether or not the email exists (prevents user enumeration)
  return sendSuccess(res, 'If an account with that email exists, a reset link has been sent.');
});

// @desc    Reset password using a valid token
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  await authService.resetPassword(token, password);

  return sendSuccess(res, 'Password reset successful. You can now log in with your new password.');
});

// @desc    Get logged-in user's profile
// @route   GET /api/auth/profile
// @access  Private
exports.getProfile = asyncHandler(async (req, res) => {
  return sendSuccess(res, 'Profile fetched successfully', { user: req.user.toSafeObject() });
});

// @desc    Update logged-in user's profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'address', 'city', 'state', 'country', 'pincode'];
  const updates = {};

  // Only allow whitelisted fields to be updated (never let user set role/isActive here)
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  // If a profile image was uploaded via multer (Cloudinary storage)
  if (req.file) {
    updates.profileImage = req.file.path; // Cloudinary secure URL
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return sendSuccess(res, 'Profile updated successfully', { user: user.toSafeObject() });
});

// @desc    Change password (while logged in)
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError('Current password is incorrect', 401);
  }

  user.password = newPassword; // hashed automatically by pre-save hook
  await user.save();

  return sendSuccess(res, 'Password changed successfully');
});
