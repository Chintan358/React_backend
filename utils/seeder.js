// utils/seeder.js
// Run with: npm run seed
// Creates the FIRST admin user, since the public /api/auth/register endpoint
// always forces role='user' for security reasons.
// Also allows clearing all data with `npm run seed -- --delete`

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const { ROLES } = require('../constants');

const seedAdmin = async () => {
  const existingAdmin = await User.findOne({ role: ROLES.ADMIN });

  if (existingAdmin) {
    console.log(`Admin already exists: ${existingAdmin.email}`);
    return;
  }

  const admin = await User.create({
    name: 'Super Admin',
    email: 'admin@ecommerce.com',
    phone: '9999999999',
    password: 'Admin@12345', // will be hashed automatically
    role: ROLES.ADMIN,
    isActive: true,
  });

  console.log('Admin user created successfully:');
  console.log(`   Email: ${admin.email}`);
  console.log('   Password: Admin@12345');
  console.log('   IMPORTANT: Change this password immediately after first login!');
};

const deleteAllData = async () => {
  await Promise.all([
    User.deleteMany(),
    Category.deleteMany(),
    Product.deleteMany(),
    Cart.deleteMany(),
    Order.deleteMany(),
    Payment.deleteMany(),
  ]);
  console.log('All data destroyed.');
};

const run = async () => {
  await connectDB();

  if (process.argv.includes('--delete')) {
    await deleteAllData();
  } else {
    await seedAdmin();
  }

  await mongoose.connection.close();
  process.exit(0);
};

run().catch((err) => {
  console.error('Seeder error:', err);
  process.exit(1);
});
