// middleware/roleMiddleware.js
// Restricts a route to one or more specific roles (e.g. only 'admin').
// Must be used AFTER the `protect` middleware, since it relies on req.user.
//
// Usage:
//   router.get('/dashboard', protect, authorize('admin'), adminController.dashboard);

const ApiError = require('../utils/ApiError');

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    // Defensive check - should never happen if `protect` runs first
    throw new ApiError('Not authorized. Please log in.', 401);
  }

  if (!allowedRoles.includes(req.user.role)) {
    throw new ApiError(
      `Access denied. This action requires one of these roles: ${allowedRoles.join(', ')}`,
      403
    );
  }

  next();
};

module.exports = authorize;
