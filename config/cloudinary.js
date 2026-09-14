// config/cloudinary.js
// Configures the Cloudinary SDK using credentials from environment variables.
// Used by config/multer.js to upload images directly to Cloudinary instead of
// storing them on local disk (local disk storage doesn't survive redeploys on
// hosts like Render, since the filesystem is ephemeral).

const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

module.exports = cloudinary;
