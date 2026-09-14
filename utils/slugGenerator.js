// utils/slugGenerator.js
// Generates a unique, URL-friendly slug for Products/Categories.
// Example: "Red Cotton T-Shirt" -> "red-cotton-t-shirt"
// If that slug already exists, appends a short random suffix.

const slugify = require('slugify');

/**
 * @param {Model} Model - Mongoose model (Product or Category)
 * @param {String} name - the text to slugify (e.g. product/category name)
 * @param {String} [excludeId] - document id to exclude (used during updates)
 */
const generateUniqueSlug = async (Model, name, excludeId = null) => {
  const baseSlug = slugify(name, { lower: true, strict: true });
  let slug = baseSlug;
  let counter = 1;

  // Keep checking DB until we find a slug that is not taken
  // eslint-disable-next-line no-await-in-loop
  while (
    // eslint-disable-next-line no-await-in-loop
    await Model.findOne({
      slug,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

module.exports = generateUniqueSlug;
