// constants/index.js
// Centralized constants used across the application.
// Keeping these in one place avoids "magic strings" scattered in the codebase.

module.exports = {
  ROLES: {
    ADMIN: 'admin',
    USER: 'user',
  },

  ORDER_STATUS: {
    PENDING: 'pending',
    PROCESSING: 'processing',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled',
  },

  PAYMENT_STATUS: {
    PENDING: 'pending',
    PAID: 'paid',
    FAILED: 'failed',
    REFUNDED: 'refunded',
  },

  PAYMENT_METHOD: {
    RAZORPAY: 'razorpay',
    COD: 'cod',
  },

  PRODUCT_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
  },

  CATEGORY_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
  },

  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,

  TAX_PERCENTAGE: 5, // 5% tax on subtotal, used by order calculation service
  FREE_SHIPPING_THRESHOLD: 999, // orders above this amount get free shipping
  STANDARD_SHIPPING_CHARGE: 49,
};
