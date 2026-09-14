// utils/ApiError.js
// A custom Error class that lets us attach an HTTP status code and
// a list of detailed errors to any error we throw in controllers/services.
// The centralized errorHandler middleware knows how to read this class.

class ApiError extends Error {
  constructor(message, statusCode = 500, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    this.success = false;

    // Captures a clean stack trace (excludes constructor call itself)
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
