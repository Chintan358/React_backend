// middleware/notFound.js
// Catches any request to a route that does not exist and forwards
// a 404 ApiError to the centralized errorHandler.

const ApiError = require('../utils/ApiError');

const notFound = (req, res, next) => {
  const error = new ApiError(`Route not found: ${req.method} ${req.originalUrl}`, 404);
  next(error);
};

module.exports = notFound;
