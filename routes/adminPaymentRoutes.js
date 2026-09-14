// routes/adminPaymentRoutes.js
// Admin-only payment viewing, mounted at /api/admin/payments

const express = require('express');
const router = express.Router();

const paymentController = require('../controllers/paymentController');
const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const { ROLES } = require('../constants');

router.use(protect, authorize(ROLES.ADMIN));

router.get('/', paymentController.getAllPayments);

module.exports = router;
