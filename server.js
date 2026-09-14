// server.js
// The actual entry point of the application.
// Responsible for: loading env vars, connecting to DB, and starting the HTTP server.

// Load environment variables from .env into process.env FIRST,
// before any other file (like app.js) tries to read them.
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// --- Catch synchronous errors that aren't handled anywhere (safety net) ---
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION! Shutting down...');
  console.error(err.name, err.message);
  process.exit(1);
});

const startServer = async () => {
  // Connect to MongoDB Atlas before accepting any HTTP traffic
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });

  // --- Catch unhandled promise rejections (e.g. a failed async DB call somewhere) ---
  process.on('unhandledRejection', (err) => {
    console.error('UNHANDLED REJECTION! Shutting down...');
    console.error(err.name, err.message);
    server.close(() => process.exit(1));
  });

  // --- Graceful shutdown on termination signals (e.g. Docker, Heroku, Ctrl+C) ---
  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    server.close(() => console.log('Process terminated.'));
  });
};

startServer();
