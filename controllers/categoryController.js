// controllers/categoryController.js

const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const ApiError = require('../utils/ApiError');
const Category = require('../models/Category');
const generateUniqueSlug = require('../utils/slugGenerator');
const { getPagination, buildPaginationMeta } = require('../utils/paginate');

// @desc    Get all categories (public - only active, non-deleted)
// @route   GET /api/categories
// @access  Public
exports.getCategories = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { search } = req.query;

  const filter = { isDeleted: false };
  if (!req.user || req.user.role !== 'admin') {
    filter.status = 'active'; // public users only see active categories
  }
  if (search) filter.name = { $regex: search, $options: 'i' };

  const [categories, totalItems] = await Promise.all([
    Category.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Category.countDocuments(filter),
  ]);

  return sendSuccess(res, 'Categories fetched successfully', {
    categories,
    pagination: buildPaginationMeta(totalItems, page, limit),
  });
});

// @desc    Get single category by id
// @route   GET /api/categories/:id
// @access  Public
exports.getCategoryById = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isDeleted: false });
  if (!category) throw new ApiError('Category not found', 404);

  return sendSuccess(res, 'Category fetched successfully', { category });
});

// @desc    Create a new category
// @route   POST /api/categories
// @access  Private/Admin
exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description, status } = req.body;

  const slug = await generateUniqueSlug(Category, name);

  const categoryData = { name, slug, description, status };
  if (req.file) {
    // req.file.path is the secure Cloudinary URL (see config/multer.js)
    categoryData.image = req.file.path;
  }

  const category = await Category.create(categoryData);

  return sendSuccess(res, 'Category created successfully', { category }, 201);
});

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Private/Admin
exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isDeleted: false });
  if (!category) throw new ApiError('Category not found', 404);

  const { name, description, status } = req.body;

  if (name && name !== category.name) {
    category.slug = await generateUniqueSlug(Category, name, category._id);
    category.name = name;
  }
  if (description !== undefined) category.description = description;
  if (status !== undefined) category.status = status;
  if (req.file) category.image = req.file.path; // Cloudinary secure URL

  await category.save();

  return sendSuccess(res, 'Category updated successfully', { category });
});

// @desc    Delete a category (soft delete)
// @route   DELETE /api/categories/:id
// @access  Private/Admin
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, isDeleted: false });
  if (!category) throw new ApiError('Category not found', 404);

  category.isDeleted = true;
  category.status = 'inactive';
  await category.save();

  return sendSuccess(res, 'Category deleted successfully', {});
});
