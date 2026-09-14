// utils/paginate.js
// Reusable pagination helper used by Product/Category/Order list endpoints.

const { DEFAULT_PAGE, DEFAULT_LIMIT } = require('../constants');

/**
 * Reads `page` and `limit` from query params and returns
 * everything needed to paginate a Mongoose query + build a meta object.
 *
 * @param {Object} query - req.query
 */
const getPagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || DEFAULT_PAGE, 1);
  const limit = Math.max(parseInt(query.limit, 10) || DEFAULT_LIMIT, 1);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Builds the pagination metadata to send back in the API response.
 */
const buildPaginationMeta = (totalItems, page, limit) => {
  const totalPages = Math.ceil(totalItems / limit) || 1;

  return {
    totalItems,
    totalPages,
    currentPage: page,
    pageSize: limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

module.exports = { getPagination, buildPaginationMeta };
