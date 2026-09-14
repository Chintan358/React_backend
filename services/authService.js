// services/authService.js
// Contains reusable business logic for authentication.
// Controllers stay thin; all the "how" lives here.

const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const sendEmail = require('../config/mailer');
const {
  generateAccessToken,
  generateRefreshToken,
} = require('../utils/generateToken');

/**
 * Registers a new user. Role is always forced to 'user' here -
 * admins must be created directly in the DB or promoted by another admin,
 * never through the public register endpoint (security best practice).
 */
const registerUser = async ({ name, email, phone, password }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError('An account with this email already exists', 409);
  }

  const user = await User.create({ name, email, phone, password });
  return user;
};

/**
 * Authenticates a user by email/password and returns tokens + safe user object.
 */
const loginUser = async ({ email, password }) => {
  // Explicitly select password since schema has `select:false` on it
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new ApiError('Your account has been deactivated. Contact support.', 403);
  }

  const tokenPayload = { id: user._id, role: user.role };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(tokenPayload);

  return { user, accessToken, refreshToken };
};

/**
 * Generates a password reset token, saves its hash on the user document,
 * and emails the plain token (as a reset link) to the user.
 */
const forgotPassword = async (email) => {
  const user = await User.findOne({ email });

  // For security, don't reveal whether the email exists or not
  if (!user) return;

  // Generate a random token, store only its HASH in the DB
  const resetToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

  try {
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      html: `
        <p>Hello ${user.name},</p>
        <p>You requested a password reset. Click the link below to set a new password. This link expires in 15 minutes.</p>
        <a href="${resetUrl}">${resetUrl}</a>
        <p>If you did not request this, please ignore this email.</p>
      `,
    });
  } catch (error) {
    // Roll back the token if email fails to send
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    throw new ApiError('Failed to send password reset email. Please try again later.', 500);
  }
};

/**
 * Verifies the reset token and updates the user's password.
 */
const resetPassword = async (token, newPassword) => {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    throw new ApiError('Password reset token is invalid or has expired', 400);
  }

  user.password = newPassword; // will be hashed by the pre-save hook
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return user;
};

module.exports = {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
};
