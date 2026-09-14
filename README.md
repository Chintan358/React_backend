# E-Commerce REST API

A complete, production-ready REST API backend for an online shopping application, built with **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. Built with a React frontend in mind — clean JSON responses, JWT auth, and a predictable folder structure.

---

## Tech Stack

| Purpose              | Package             |
|----------------------|----------------------|
| Server framework      | Express.js          |
| Database             | MongoDB Atlas + Mongoose |
| Authentication        | JSON Web Tokens (jsonwebtoken) |
| Password hashing      | bcryptjs             |
| Validation            | express-validator     |
| File uploads          | Multer (local disk storage) |
| Payments              | Razorpay             |
| Email                 | Nodemailer            |
| Logging               | Morgan                |
| Security              | Helmet, express-rate-limit, express-mongo-sanitize, xss-clean, cors |
| Dev tooling           | Nodemon               |

---

## Folder Structure

```
ecommerce-backend/
├── config/              # DB, Razorpay, Multer, Mailer configuration
│   ├── db.js
│   ├── razorpay.js
│   ├── multer.js
│   └── mailer.js
├── constants/            # App-wide constants (roles, statuses, tax %, etc.)
│   └── index.js
├── controllers/          # Request handlers (thin - business logic lives in services/)
│   ├── authController.js
│   ├── userController.js
│   ├── categoryController.js
│   ├── productController.js
│   ├── cartController.js
│   ├── orderController.js
│   └── paymentController.js
├── middleware/           # Express middleware
│   ├── authMiddleware.js     # JWT verification (protect)
│   ├── roleMiddleware.js     # Role-based authorization (authorize)
│   ├── validateRequest.js    # express-validator error formatter
│   ├── errorHandler.js       # Centralized error handler
│   └── notFound.js           # 404 handler
├── models/               # Mongoose schemas
│   ├── User.js
│   ├── Category.js
│   ├── Product.js
│   ├── Cart.js
│   ├── Order.js
│   └── Payment.js
├── routes/               # Route definitions, mounted under /api
│   ├── index.js               # aggregates every route module
│   ├── authRoutes.js
│   ├── userRoutes.js           # admin: users + dashboard
│   ├── categoryRoutes.js
│   ├── productRoutes.js
│   ├── cartRoutes.js
│   ├── orderRoutes.js
│   ├── adminOrderRoutes.js
│   ├── paymentRoutes.js
│   └── adminPaymentRoutes.js
├── services/             # Reusable business logic
│   ├── authService.js
│   ├── orderService.js
│   └── paymentService.js
├── utils/                # Small reusable helpers
│   ├── apiResponse.js
│   ├── ApiError.js
│   ├── asyncHandler.js
│   ├── generateToken.js
│   ├── slugGenerator.js
│   ├── paginate.js
│   └── seeder.js
├── validators/           # express-validator rule chains
│   ├── authValidator.js
│   ├── categoryValidator.js
│   ├── productValidator.js
│   ├── cartValidator.js
│   ├── orderValidator.js
│   └── paymentValidator.js
├── uploads/              # Locally stored uploaded images
│   ├── products/
│   ├── categories/
│   └── users/
├── public/               # Any other static assets
├── app.js                # Express app config (middleware + routes)
├── server.js             # Entry point (starts the HTTP server)
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js v18+
- A MongoDB Atlas cluster (or local MongoDB instance)
- A Razorpay account (test mode keys are fine for development)

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Copy the example file and fill in your real values:
```bash
cp .env.example .env
```

Key variables:
```
MONGODB_URI=<your MongoDB Atlas connection string>
JWT_SECRET=<a long random string>
JWT_REFRESH_SECRET=<a different long random string>
RAZORPAY_KEY_ID=<your Razorpay key id>
RAZORPAY_KEY_SECRET=<your Razorpay key secret>
SMTP_USER / SMTP_PASS=<credentials for sending forgot-password emails>
```

**Never commit your real `.env` file** — it's already excluded via `.gitignore`.

### 4. Seed the first Admin user
The public `/api/auth/register` endpoint only ever creates regular `user` accounts (a security best practice — you don't want strangers registering themselves as admin). To create your first Admin, run:
```bash
npm run seed
```
This creates:
```
Email: admin@ecommerce.com
Password: Admin@12345
```
**Change this password immediately** after your first login via `PUT /api/auth/change-password`.

To wipe all collections (careful — destructive):
```bash
npm run seed -- --delete
```

### 5. Run the project
```bash
# Development (auto-restarts on file changes via nodemon)
npm run dev

# Production
npm start
```
Server runs at `http://localhost:5000` by default (or whatever `PORT` you set in `.env`).

---

## Standard API Response Format

Every endpoint responds using this exact shape:

**Success**
```json
{
  "success": true,
  "message": "Descriptive success message",
  "data": { }
}
```

**Failure**
```json
{
  "success": false,
  "message": "Descriptive error message",
  "errors": []
}
```

---

## Authentication Flow (JWT)

1. `POST /api/auth/login` returns a short-lived **access token** in the JSON body, and sets a long-lived **refresh token** as an `httpOnly` cookie.
2. Send the access token on every protected request:
   ```
   Authorization: Bearer <accessToken>
   ```
3. When the access token expires (`401` with message about expiry), call `POST /api/auth/refresh-token`. The browser automatically sends the refresh token cookie; you get back a new access token.
4. `POST /api/auth/logout` clears the refresh token cookie.

Roles are simple: `admin` and `user`. Role + active-status are checked on every request via `authMiddleware` + `roleMiddleware`.

---

## Full API Endpoint Reference

### Auth — `/api/auth`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Register a new user |
| POST | `/login` | Public | Login, returns access token + refresh cookie |
| POST | `/logout` | Private | Clears refresh token cookie |
| POST | `/refresh-token` | Public (cookie) | Issue new access token |
| POST | `/forgot-password` | Public | Sends password reset email |
| POST | `/reset-password` | Public | Resets password using emailed token |
| GET | `/profile` | Private | Get logged-in user's profile |
| PUT | `/profile` | Private | Update profile (supports `profileImage` file upload) |
| PUT | `/change-password` | Private | Change password while logged in |

### Categories — `/api/categories`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List categories (search, pagination) |
| GET | `/:id` | Public | Get single category |
| POST | `/` | Admin | Create category (supports `image` upload) |
| PUT | `/:id` | Admin | Update category |
| DELETE | `/:id` | Admin | Soft-delete category |

### Products — `/api/products`
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/` | Public | List products — filter by `category`, `minPrice`, `maxPrice`, `brand`; sort via `sort=price` / `-price`; paginate via `page`/`limit` |
| GET | `/search?q=...` | Public | Full-text search |
| GET | `/latest` | Public | Most recently added products |
| GET | `/featured` | Public | Featured products |
| GET | `/:id/related` | Public | Related products (same category) |
| GET | `/:id` | Public | Single product details |
| POST | `/:id/reviews` | Private | Add a rating/review |
| POST | `/` | Admin | Create product (supports up to 5 `images`) |
| PUT | `/:id` | Admin | Update product |
| DELETE | `/:id` | Admin | Soft-delete product |

### Cart — `/api/cart` (all routes Private/User)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Get current user's cart |
| POST | `/` | Add item to cart `{ productId, quantity }` |
| PUT | `/:itemId` | Update quantity of a cart item |
| DELETE | `/:itemId` | Remove a single item |
| DELETE | `/` | Clear entire cart |

### Orders — `/api/orders` (all routes Private/User)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/` | Create order from current cart `{ shippingAddress, paymentMethod }` |
| GET | `/my-orders` | Logged-in user's order history |
| GET | `/:id` | Order details (owner or admin) |
| PUT | `/:id/cancel` | Cancel an order (restores stock) |

### Payments — `/api/payments` (all routes Private/User)
| Method | Endpoint | Description |
|---|---|---|
| POST | `/create-order` | Create a Razorpay order for an existing internal order `{ orderId }` |
| POST | `/verify` | Verify Razorpay signature after checkout `{ razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }` |
| GET | `/my-payments` | Logged-in user's payment history |

### Admin — `/api/admin` (all routes Admin only)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Summary stats: users, products, orders, revenue |
| GET | `/users` | List all users (search, pagination) |
| GET | `/users/:id` | Get a single user |
| PUT | `/users/:id/activate` | Activate a user account |
| PUT | `/users/:id/deactivate` | Deactivate a user account |
| DELETE | `/users/:id` | Permanently delete a user |
| GET | `/orders` | List all orders (filter by status) |
| PUT | `/orders/:id/status` | Update order status |
| GET | `/payments` | List all payment records |

---

## MongoDB Models Overview

- **User** — name, email, phone, hashed password, role (`admin`/`user`), `isActive`, address fields, profile image, reset-password token fields.
- **Category** — name, unique slug, image, description, status, soft-delete flag.
- **Product** — category ref, name, unique slug, description, price/discountPrice, stock, sku, brand, images[], thumbnail, embedded reviews[], rating, status, `isFeatured`, soft-delete flag. Has a text index for search.
- **Cart** — one document per user, embedded item sub-documents (product ref, quantity, price snapshot), auto-recalculated total.
- **Order** — user ref, snapshot of purchased products (name/price captured at order time so history stays accurate), subtotal/tax/shipping/grandTotal, payment & order status, shipping address, payment method.
- **Payment** — user ref, order ref, Razorpay order/payment/signature ids, amount, currency, status. One record per payment attempt (audit trail).

---

## Razorpay Integration Flow

1. Frontend calls `POST /api/orders` to create the internal order (status: `pending`).
2. Frontend calls `POST /api/payments/create-order` with `{ orderId }`. Backend creates a Razorpay order and returns `razorpayOrderId`, `amount`, `currency`, and `keyId`.
3. Frontend opens Razorpay Checkout using those values.
4. On success, Razorpay returns `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature` to the frontend.
5. Frontend calls `POST /api/payments/verify` with those three values plus the internal `orderId`.
6. Backend re-computes the HMAC-SHA256 signature server-side and compares it — **this is the step that actually proves the payment is genuine**, never trust the frontend alone. On match, both the `Payment` and `Order` records are marked `paid`.

---

## Security Measures Implemented

- **Helmet** — sets secure HTTP headers.
- **express-rate-limit** — limits requests per IP on all `/api` routes.
- **express-mongo-sanitize** — strips `$`/`.` operators from user input to prevent NoSQL injection.
- **xss-clean** — sanitizes user input against stored XSS.
- **cors** — configured with `credentials: true` and a specific `CLIENT_URL` origin.
- **bcryptjs** — passwords are always hashed (never stored in plain text), hashing happens automatically via a Mongoose `pre('save')` hook.
- **JWT expiry** — short-lived access tokens (default 15m) + refresh token rotation flow.
- **Centralized error handler** — never leaks stack traces in production; converts Mongoose/JWT/Multer errors into safe, consistent JSON.
- **Role + ownership checks** — e.g. a user can only view/cancel their own orders; only admins can manage products, categories, users, and order status.

---

## Extra Features Implemented

- Pagination (`page`, `limit`) + sorting (`sort=field` / `-field`) + filtering across products/categories/orders/users.
- Full-text product search (`$text` index on name/description/brand).
- Soft delete for Products and Categories (`isDeleted` flag — data is never actually destroyed).
- Automatic, collision-safe slug generation for Products and Categories.
- Stock management — stock is deducted when an order is placed and restored automatically if the order is cancelled.
- Product rating system driven by embedded reviews.
- Centralized `ApiError` class + `asyncHandler` wrapper so every controller stays clean (no repetitive try/catch boilerplate) while still guaranteeing every error is caught.

---

## Testing the API

Import the endpoints above into Postman/Insomnia/Thunder Client. Suggested flow:
1. `POST /api/auth/register` → create a user
2. `POST /api/auth/login` → copy the `accessToken`
3. Run `npm run seed` once → login as admin → create a Category → create a Product (with image upload, `multipart/form-data`, field name `images`)
4. As a regular user: browse products → `POST /api/cart` → `POST /api/orders` → `POST /api/payments/create-order` → complete Razorpay test checkout → `POST /api/payments/verify`

---

## Notes for a React Developer New to Node.js

- Every file has beginner-friendly comments explaining **why**, not just **what**.
- `app.js` vs `server.js`: `app.js` only *configures* Express (middleware + routes); `server.js` is what actually calls `.listen()`. This split makes the app easier to test later (you can import `app` in a test file without starting a real server).
- Controllers never talk to Razorpay/email/stock logic directly — that lives in `services/`, so controllers stay focused purely on handling the HTTP request/response.
- `asyncHandler` exists so you don't have to write `try { ... } catch(err) { next(err) }` in every single controller function — errors thrown anywhere inside an `asyncHandler`-wrapped function are automatically caught and routed to the centralized error handler.
