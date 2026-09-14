// routes/productRoutes.js
// IMPORTANT: specific static routes (/search, /latest, /featured) must be
// declared BEFORE the dynamic "/:id" route, otherwise Express would treat
// "search"/"latest"/"featured" as an :id value.

const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateRequest');
const { uploadProductImages } = require('../config/multer');
const {
  createProductValidator,
  updateProductValidator,
  productIdValidator,
  addReviewValidator,
} = require('../validators/productValidator');
const { ROLES } = require('../constants');

// --- Public routes ---
router.get('/', productController.getProducts);
router.get('/search', productController.searchProducts);
router.get('/latest', productController.getLatestProducts);
router.get('/featured', productController.getFeaturedProducts);
router.get('/:id/related', productIdValidator, validateRequest, productController.getRelatedProducts);
router.get('/:id', productIdValidator, validateRequest, productController.getProductById);

// --- Private/User routes ---
router.post(
  '/:id/reviews',
  protect,
  addReviewValidator,
  validateRequest,
  productController.addProductReview
);

// --- Admin only routes ---
router.post(
  '/',
  protect,
  authorize(ROLES.ADMIN),
  uploadProductImages.array('images', 5), // up to 5 images per product
  createProductValidator,
  validateRequest,
  productController.createProduct
);

router.put(
  '/:id',
  protect,
  authorize(ROLES.ADMIN),
  uploadProductImages.array('images', 5),
  updateProductValidator,
  validateRequest,
  productController.updateProduct
);

router.delete(
  '/:id',
  protect,
  authorize(ROLES.ADMIN),
  productIdValidator,
  validateRequest,
  productController.deleteProduct
);

module.exports = router;
