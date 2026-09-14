// routes/index.js
// Aggregates every route module and mounts it under /api.
// app.js only needs to import THIS file, keeping app.js clean.

const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const categoryRoutes = require('./categoryRoutes');
const productRoutes = require('./productRoutes');
const cartRoutes = require('./cartRoutes');
const orderRoutes = require('./orderRoutes');
const paymentRoutes = require('./paymentRoutes');

// Admin-only route groups
const adminUserRoutes = require('./userRoutes'); // exposes /dashboard and /users under /api/admin
const adminOrderRoutes = require('./adminOrderRoutes');
const adminPaymentRoutes = require('./adminPaymentRoutes');

// --- Public / User-facing resources ---
router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);

// --- Admin resources (each sub-router already enforces protect + authorize('admin')) ---
router.use('/admin', adminUserRoutes); // /api/admin/dashboard, /api/admin/users
router.use('/admin/orders', adminOrderRoutes); // /api/admin/orders
router.use('/admin/payments', adminPaymentRoutes); // /api/admin/payments

// Simple health check route - useful for uptime monitors / load balancers
router.get('/health', (req, res) => {
  res.status(200).json({ success: true, message: 'API is healthy', data: { uptime: process.uptime() } });
});

module.exports = router;
