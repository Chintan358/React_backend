// routes/orderRoutes.js
// User-facing order routes, mounted at /api/orders

const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const protect = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const {
  createOrderValidator,
  orderIdValidator,
  cancelOrderValidator,
} = require('../validators/orderValidator');

router.use(protect); // every route below requires authentication

router.post('/', createOrderValidator, validateRequest, orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);
router.get('/:id', orderIdValidator, validateRequest, orderController.getOrderById);
router.put(
  '/:id/cancel',
  cancelOrderValidator,
  validateRequest,
  orderController.cancelOrder
);

module.exports = router;
