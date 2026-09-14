// routes/paymentRoutes.js
// User-facing payment routes, mounted at /api/payments

const express = require('express');
const router = express.Router();

const paymentController = require('../controllers/paymentController');
const protect = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const {
  createRazorpayOrderValidator,
  verifyPaymentValidator,
} = require('../validators/paymentValidator');

router.use(protect); // every route below requires authentication

router.post(
  '/create-order',
  createRazorpayOrderValidator,
  validateRequest,
  paymentController.createPaymentOrder
);
router.post('/verify', verifyPaymentValidator, validateRequest, paymentController.verifyPayment);
router.get('/my-payments', paymentController.getMyPayments);

module.exports = router;
