// Load environment variables from .env file
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit'); // NEW: Import rate limiting

// Import routes
const authRoutes = require('./routes/authRoutes');
const habitRoutes = require('./routes/habitRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware to parse JSON request bodies
app.use(express.json());

// --- 1. Rate Limiting Middleware (NEW FEATURE) ---
const limiter = rateLimit({
    // windowMs is the time window for the limit (e.g., 1 hour)
    windowMs: process.env.RATE_LIMIT_WINDOW_HOURS * 60 * 60 * 1000, 
    // max is the maximum number of requests (e.g., 100)
    max: process.env.RATE_LIMIT_MAX_REQUESTS, 
    standardHeaders: true, 
    legacyHeaders: false, 
    message: 'Too many requests from this IP, please try again after an hour.'
});

// Apply the rate limiting middleware to all requests
app.use(limiter); 

// --- 2. Connect to Database ---
const connectDB = async () => {
  try {
    // The strictQuery option suppresses a deprecation warning
    mongoose.set('strictQuery', true);
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected successfully.');
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    // CRITICAL: Exit process if connection fails to prevent the app from starting without a database
    process.exit(1); 
  }
};

// --- 3. Define Routes ---
// Base route
app.get('/', (req, res) => {
    res.send('Welcome to the Habit Tracker API!');
});

// Authentication routes (Public: /api/v1/auth/register, /api/v1/auth/login)
app.use('/api/v1/auth', authRoutes);

// Habit management and tracking routes (Protected by auth middleware)
app.use('/api/v1', habitRoutes);

// --- 4. Start Server ---
// Connect to DB, then start listening for requests
const start = async () => {
    await connectDB();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start();
