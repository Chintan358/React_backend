// middleware/errorHandler.js
// The LAST middleware in the chain (registered in app.js after all routes).
// Catches every error thrown/forwarded via next(err) across the whole app
// and converts it into the standard { success:false, message, errors } shape.

const ApiError = require('../utils/ApiError');

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  // --- Convert known Mongoose/JS errors into our ApiError format ---

  // Invalid MongoDB ObjectId (e.g. malformed id in URL param)
  if (err.name === 'CastError') {
    error = new ApiError(`Invalid value for field '${err.path}': ${err.value}`, 400);
  }

  // Mongoose validation errors (schema-level required/min/max etc.)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((val) => val.message);
    error = new ApiError('Validation failed', 400, messages);
  }

  // Duplicate key error (e.g. email or slug already exists)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    error = new ApiError(`Duplicate value for field '${field}'. Please use another value.`, 409);
  }

  // JWT errors that weren't already caught in authMiddleware
  if (err.name === 'JsonWebTokenError') {
    error = new ApiError('Invalid token. Please log in again.', 401);
  }
  if (err.name === 'TokenExpiredError') {
    error = new ApiError('Your session has expired. Please log in again.', 401);
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    error = new ApiError(`File upload error: ${err.message}`, 400);
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal Server Error';
  const errors = error.errors || [];

  // Log full error server-side for debugging (never send stack trace to client)
  console.error(`[ERROR] ${req.method} ${req.originalUrl} -> ${message}`);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

module.exports = errorHandler;
