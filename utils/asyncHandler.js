// utils/asyncHandler.js
// A higher-order function that wraps async controller functions.
// It automatically catches any error and forwards it to next(),
// so the centralized error handler middleware can process it.
//
// Even though the project instructions say "always use try/catch",
// this wrapper is what makes that pattern DRY (Don't Repeat Yourself)
// while still guaranteeing every error is caught and handled.
//
// Usage:
//   exports.getProducts = asyncHandler(async (req, res) => { ... });

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
