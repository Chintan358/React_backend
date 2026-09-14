// app.js
// Configures the Express application: security middleware, body parsing,
// static file serving, route mounting, and error handling.
// This file does NOT start the server - see server.js for that.

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');
const path = require('path');

const routes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// --- SECURITY MIDDLEWARE ---

// Sets various HTTP headers to help protect the app (XSS, clickjacking, etc.)
// app.use(helmet());
app.set("trust proxy", 1);

app.use(express.json());
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
  })
);

// Enables Cross-Origin Resource Sharing so the React frontend (different origin) can call this API
app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
    credentials: true, // allows cookies (refresh token) to be sent cross-origin
  })
);

// Rate limiting - protects against brute-force / DoS attacks
const limiter = rateLimit({
  windowMs: (Number(process.env.RATE_LIMIT_WINDOW_MIN) || 15) * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please try again later.',
    errors: [],
  },
});
app.use('/api', limiter);

// --- BODY PARSING MIDDLEWARE ---
app.use(express.json({ limit: '10kb' })); // parses JSON bodies, limits payload size
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser()); // parses cookies (needed for refresh token)

// Sanitizes user input to prevent MongoDB operator injection (e.g. { "$gt": "" })
app.use(mongoSanitize());

// Cleans user input from malicious HTML/JS (prevents stored XSS attacks)
app.use(xss());

// --- LOGGING MIDDLEWARE ---
// Only log HTTP requests in development for a cleaner production console
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// --- STATIC FILES ---
// Serves uploaded images so the frontend can display them directly,
// e.g. http://localhost:5000/uploads/products/images-12345.png
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// --- ROUTES ---
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the E-Commerce REST API',
    data: { docs: '/api/health' },
  });
});

app.use('/api', routes);

// --- ERROR HANDLING (must be registered LAST) ---
app.use(notFound); // catches unmatched routes -> 404
app.use(errorHandler); // catches every thrown/forwarded error -> standard JSON response

module.exports = app;
