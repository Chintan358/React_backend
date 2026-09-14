// utils/apiResponse.js
// Ensures every API response in the whole project follows the SAME shape.
// This makes life much easier for frontend (React) developers consuming the API.

/**
 * Send a success response
 * @param {Object} res - Express response object
 * @param {String} message - human readable message
 * @param {Object|Array} data - payload to send back
 * @param {Number} statusCode - HTTP status code (default 200)
 */
const sendSuccess = (res, message = 'Success', data = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Send a failure/error response
 * @param {Object} res - Express response object
 * @param {String} message - human readable error message
 * @param {Array} errors - array of detailed error objects/strings
 * @param {Number} statusCode - HTTP status code (default 400)
 */
const sendError = (res, message = 'Something went wrong', errors = [], statusCode = 400) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

module.exports = { sendSuccess, sendError };
