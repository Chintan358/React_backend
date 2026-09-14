// config/db.js
// Handles the MongoDB Atlas connection using Mongoose.
// The connection string is NEVER hardcoded - it always comes from .env

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // mongoose.connect returns a promise, so we await it
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    // Exit process with failure if DB connection fails.
    // There is no point running the server without a database.
    process.exit(1);
  }
};

// Listen for runtime connection issues (after initial connection succeeds)
mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected. Attempting to reconnect is handled by the driver.');
});

module.exports = connectDB;
