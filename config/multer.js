// config/multer.js
// Uploads images directly to Cloudinary instead of the local disk. Different
// "folders" are used for products, categories, and user profile images.
//
// Why: hosts like Render use an ephemeral filesystem - anything written to
// disk (e.g. local /uploads) is wiped on every redeploy/restart. Cloudinary
// stores the files remotely so URLs keep working across deployments.
//
// Implementation note: we don't use the multer-storage-cloudinary package
// because it only supports Cloudinary SDK v1 as a peer dependency, which
// conflicts with cloudinary v2. Instead, multer parses the upload into memory
// (as a Buffer), and we push that buffer to Cloudinary ourselves via
// cloudinary.uploader.upload_stream. Routes/controllers are unaffected -
// req.file / req.files still end up with a `.path` (secure URL) and
// `.filename` (Cloudinary public_id), same shape as before.

const multer = require('multer');
const cloudinary = require('./cloudinary');

// Only allow common image mime types
const imageFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp|gif/;
  const mimeValid = allowedTypes.test(file.mimetype);

  if (mimeValid) {
    return cb(null, true);
  }
  cb(new Error('Only image files (jpeg, jpg, png, webp, gif) are allowed'));
};

const maxSizeBytes = (Number(process.env.MAX_FILE_UPLOAD_MB) || 5) * 1024 * 1024;

// Parses multipart form data into memory (req.file.buffer / req.files[].buffer)
// instead of writing to disk.
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: { fileSize: maxSizeBytes },
});

// Uploads a single in-memory buffer to Cloudinary and resolves with the result
const uploadBufferToCloudinary = (buffer, folderName) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `ecommerce/${folderName}`,
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    stream.end(buffer);
  });

// Wraps a multer middleware: after multer parses the file(s) into memory,
// this pushes them to Cloudinary and attaches `.path` (secure URL) and
// `.filename` (public_id) to req.file / req.files, so controller code that
// reads req.file.path / file.path keeps working unchanged.
const withCloudinaryUpload = (multerMiddleware, folderName) => (req, res, next) => {
  multerMiddleware(req, res, async (err) => {
    if (err) return next(err);

    try {
      if (req.file) {
        const result = await uploadBufferToCloudinary(req.file.buffer, folderName);
        req.file.path = result.secure_url;
        req.file.filename = result.public_id;
      }

      if (req.files && req.files.length > 0) {
        const results = await Promise.all(
          req.files.map((file) => uploadBufferToCloudinary(file.buffer, folderName))
        );
        req.files.forEach((file, i) => {
          file.path = results[i].secure_url;
          file.filename = results[i].public_id;
        });
      }

      next();
    } catch (uploadErr) {
      next(uploadErr);
    }
  });
};

// Returns an object with the same `.single()` / `.array()` API multer normally
// exposes, so route files don't need to change at all.
const createUploader = (folderName) => ({
  single: (fieldName) => withCloudinaryUpload(memoryUpload.single(fieldName), folderName),
  array: (fieldName, maxCount) =>
    withCloudinaryUpload(memoryUpload.array(fieldName, maxCount), folderName),
});

module.exports = {
  uploadProductImages: createUploader('products'),
  uploadCategoryImage: createUploader('categories'),
  uploadUserProfileImage: createUploader('users'),
};
