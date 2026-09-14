// utils/generateToken.js
// Helper functions to create and verify JWT Access & Refresh tokens.

const jwt = require('jsonwebtoken');

/**
 * Generates a short-lived Access Token.
 * Contains the user's id and role so middleware can authorize requests
 * without hitting the database every time.
 */
const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '15m',
  });
};

/**
 * Generates a long-lived Refresh Token.
 * Used to issue a new access token without forcing the user to log in again.
 */
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
  });
};

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_SECRET);

const verifyRefreshToken = (token) => jwt.verify(token, process.env.JWT_REFRESH_SECRET);

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
