// routes/authRoutes.js

const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { uploadUserProfileImage } = require('../config/multer');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  resetPasswordValidator,
  updateProfileValidator,
  changePasswordValidator,
} = require('../validators/authValidator');

// --- Public routes ---
router.post('/register', registerValidator, validateRequest, authController.register);
router.post('/login', loginValidator, validateRequest, authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', forgotPasswordValidator, validateRequest, authController.forgotPassword);
router.post('/reset-password', resetPasswordValidator, validateRequest, authController.resetPassword);

// --- Private routes (require valid access token) ---
router.post('/logout', protect, authController.logout);
router.get('/profile', protect, authController.getProfile);
router.put(
  '/profile',
  protect,
  uploadUserProfileImage.single('profileImage'),
  updateProfileValidator,
  validateRequest,
  authController.updateProfile
);
router.put(
  '/change-password',
  protect,
  changePasswordValidator,
  validateRequest,
  authController.changePassword
);

module.exports = router;
