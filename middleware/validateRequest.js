// middleware/validateRequest.js
// Runs after express-validator's chain of checks.
// Collects any validation errors and returns a standard error response.

const { validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // Format errors into a simple array of { field, message }
    const formattedErrors = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return sendError(res, 'Validation failed', formattedErrors, 422);
  }

  next();
};

module.exports = validateRequest;
