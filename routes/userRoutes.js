// routes/userRoutes.js
// All routes here are Admin-only (mounted at /api/admin/users and /api/admin/dashboard)

const express = require('express');
const router = express.Router();
const { param } = require('express-validator');

const userController = require('../controllers/userController');
const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { ROLES } = require('../constants');

// Every route below requires: valid token + admin role
router.use(protect, authorize(ROLES.ADMIN));

router.get('/dashboard', userController.getDashboardStats);

router.get('/users', userController.getAllUsers);
router.get('/users/:id', [param('id').isMongoId()], validateRequest, userController.getUserById);
router.put(
  '/users/:id/activate',
  [param('id').isMongoId()],
  validateRequest,
  userController.activateUser
);
router.put(
  '/users/:id/deactivate',
  [param('id').isMongoId()],
  validateRequest,
  userController.deactivateUser
);
router.delete('/users/:id', [param('id').isMongoId()], validateRequest, userController.deleteUser);

module.exports = router;
