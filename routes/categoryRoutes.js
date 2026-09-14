// routes/categoryRoutes.js

const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');
const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { uploadCategoryImage } = require('../config/multer');
const {
  createCategoryValidator,
  updateCategoryValidator,
  categoryIdValidator,
} = require('../validators/categoryValidator');
const { ROLES } = require('../constants');

// --- Public routes ---
router.get('/', categoryController.getCategories);
router.get('/:id', categoryIdValidator, validateRequest, categoryController.getCategoryById);

// --- Admin only routes ---
router.post(
  '/',
  protect,
  authorize(ROLES.ADMIN),
  uploadCategoryImage.single('image'),
  createCategoryValidator,
  validateRequest,
  categoryController.createCategory
);

router.put(
  '/:id',
  protect,
  authorize(ROLES.ADMIN),
  uploadCategoryImage.single('image'),
  updateCategoryValidator,
  validateRequest,
  categoryController.updateCategory
);

router.delete(
  '/:id',
  protect,
  authorize(ROLES.ADMIN),
  categoryIdValidator,
  validateRequest,
  categoryController.deleteCategory
);

module.exports = router;
