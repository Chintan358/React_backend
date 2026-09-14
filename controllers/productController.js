// controllers/productController.js

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const Product = require('../models/Product');
const generateUniqueSlug = require('../utils/slugGenerator');
const { getPagination, buildPaginationMeta } = require('../utils/paginate');

// @desc    Get all products with filter, search, sort & pagination
// @route   GET /api/products
// @access  Public
// Query params supported:
//   page, limit, sort (e.g. "price", "-price", "-createdAt")
//   category, minPrice, maxPrice, brand, status
exports.getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { category, minPrice, maxPrice, brand, sort } = req.query;

  const filter = { isDeleted: false };

  // Only admins can see inactive products by default
  if (!req.user || req.user.role !== 'admin') {
    filter.status = 'active';
  }

  if (category) filter.category = category;
  if (brand) filter.brand = { $regex: brand, $options: 'i' };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  // Sorting: default newest first. Accepts "-price", "price", "-rating" etc.
  const sortOption = sort ? sort.split(',').join(' ') : '-createdAt';

  const [products, totalItems] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return sendSuccess(res, 'Products fetched successfully', {
    products,
    pagination: buildPaginationMeta(totalItems, page, limit),
  });
});

// @desc    Search products by keyword (name, description, brand)
// @route   GET /api/products/search
// @access  Public
exports.searchProducts = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const { page, limit, skip } = getPagination(req.query);

  if (!q || !q.trim()) {
    throw new ApiError('Search query "q" is required', 400);
  }

  const filter = {
    isDeleted: false,
    status: 'active',
    $text: { $search: q },
  };

  const [products, totalItems] = await Promise.all([
    Product.find(filter, { score: { $meta: 'textScore' } })
      .populate('category', 'name slug')
      .sort({ score: { $meta: 'textScore' } })
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  return sendSuccess(res, 'Search results fetched successfully', {
    products,
    pagination: buildPaginationMeta(totalItems, page, limit),
  });
});

// @desc    Get the most recently added products
// @route   GET /api/products/latest
// @access  Public
exports.getLatestProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 50);

  const products = await Product.find({ isDeleted: false, status: 'active' })
    .populate('category', 'name slug')
    .sort('-createdAt')
    .limit(limit);

  return sendSuccess(res, 'Latest products fetched successfully', { products });
});

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
exports.getFeaturedProducts = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 10, 50);

  const products = await Product.find({
    isDeleted: false,
    status: 'active',
    isFeatured: true,
  })
    .populate('category', 'name slug')
    .sort('-createdAt')
    .limit(limit);

  return sendSuccess(res, 'Featured products fetched successfully', { products });
});

// @desc    Get products related to a given product (same category)
// @route   GET /api/products/:id/related
// @access  Public
exports.getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) throw new ApiError('Product not found', 404);

  const limit = Math.min(Number(req.query.limit) || 8, 20);

  const relatedProducts = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
    isDeleted: false,
    status: 'active',
  })
    .populate('category', 'name slug')
    .limit(limit);

  return sendSuccess(res, 'Related products fetched successfully', { products: relatedProducts });
});

// @desc    Get a single product by id
// @route   GET /api/products/:id
// @access  Public
exports.getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false }).populate(
    'category',
    'name slug'
  );
  if (!product) throw new ApiError('Product not found', 404);

  return sendSuccess(res, 'Product fetched successfully', { product });
});

// @desc    Create a new product (with image upload)
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = asyncHandler(async (req, res) => {
  const { category, name, description, price, discountPrice, stock, sku, brand, isFeatured } =
    req.body;

  const slug = await generateUniqueSlug(Product, name);

  const productData = {
    category,
    name,
    slug,
    description,
    price,
    discountPrice: discountPrice || undefined,
    stock,
    sku: sku || undefined,
    brand,
    isFeatured: isFeatured === 'true' || isFeatured === true,
  };

  // req.files comes from multer.array('images') - see routes/productRoutes.js
  // file.path is the secure Cloudinary URL (see config/multer.js)
  if (req.files && req.files.length > 0) {
    productData.images = req.files.map((file) => file.path);
    productData.thumbnail = productData.images[0];
  }

  const product = await Product.create(productData);

  return sendSuccess(res, 'Product created successfully', { product }, 201);
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) throw new ApiError('Product not found', 404);

  const updatableFields = [
    'category',
    'description',
    'price',
    'discountPrice',
    'stock',
    'sku',
    'brand',
    'status',
    'isFeatured',
  ];

  updatableFields.forEach((field) => {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  });

  if (req.body.name && req.body.name !== product.name) {
    product.slug = await generateUniqueSlug(Product, req.body.name, product._id);
    product.name = req.body.name;
  }

  // Append new images if uploaded, keep existing ones
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((file) => file.path); // Cloudinary secure URLs
    product.images = [...product.images, ...newImages];
    if (!product.thumbnail) product.thumbnail = newImages[0];
  }

  await product.save();

  return sendSuccess(res, 'Product updated successfully', { product });
});

// @desc    Delete a product (soft delete)
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) throw new ApiError('Product not found', 404);

  product.isDeleted = true;
  product.status = 'inactive';
  await product.save();

  return sendSuccess(res, 'Product deleted successfully', {});
});

// @desc    Add a review & rating to a product
// @route   POST /api/products/:id/reviews
// @access  Private/User
exports.addProductReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  const product = await Product.findOne({ _id: req.params.id, isDeleted: false });
  if (!product) throw new ApiError('Product not found', 404);

  // Prevent the same user from reviewing twice
  const alreadyReviewed = product.reviews.find(
    (r) => r.user.toString() === req.user._id.toString()
  );
  if (alreadyReviewed) {
    throw new ApiError('You have already reviewed this product', 409);
  }

  product.reviews.push({
    user: req.user._id,
    name: req.user.name,
    rating: Number(rating),
    comment,
  });

  product.numReviews = product.reviews.length;
  product.rating =
    product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length;

  await product.save();

  return sendSuccess(res, 'Review added successfully', { product }, 201);
});
