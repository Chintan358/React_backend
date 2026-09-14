// routes/adminOrderRoutes.js
// Admin-only order management, mounted at /api/admin/orders

const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { updateOrderStatusValidator } = require('../validators/orderValidator');
const { ROLES } = require('../constants');

router.use(protect, authorize(ROLES.ADMIN));

router.get('/', orderController.getAllOrders);
router.put(
  '/:id/status',
  updateOrderStatusValidator,
  validateRequest,
  orderController.updateOrderStatus
);

module.exports = router;
