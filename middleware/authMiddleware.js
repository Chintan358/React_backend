// middleware/authMiddleware.js
// Verifies the JWT Access Token sent in the Authorization header (Bearer <token>).
// If valid, attaches the logged-in user document to req.user.

const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/generateToken');
const User = require('../models/User');

const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Expect header format: "Authorization: Bearer <token>"
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError('Not authorized. No token provided.', 401);
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (error) {
    // Distinguish expired tokens so frontend knows to call refresh-token flow
    if (error.name === 'TokenExpiredError') {
      throw new ApiError('Access token expired. Please refresh your session.', 401);
    }
    throw new ApiError('Not authorized. Invalid token.', 401);
  }

  // Fetch fresh user data (in case role/isActive changed since token was issued)
  const user = await User.findById(decoded.id);

  if (!user) {
    throw new ApiError('The user belonging to this token no longer exists.', 401);
  }

  if (!user.isActive) {
    throw new ApiError('Your account has been deactivated. Contact support.', 403);
  }

  req.user = user;
  next();
});

module.exports = protect;
