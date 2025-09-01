const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const xss = require('xss-clean');
const mongoSanitize = require('express-mongo-sanitize');
const dotenv = require('dotenv');
const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const mongoose = require('mongoose');
const cookieParser   = require('cookie-parser');
const activityRoutes = require('./routes/activityRoutes');
const adminRoutes = require('./routes/adminRoutes');
const app = express();


// Load environment variables
dotenv.config();

require('./models/User'); 

const allowedOrigins = [
  'http://localhost:5500',
  'http://127.0.0.1:5500'
];

app.use(cors({
  origin(origin, callback) {
    // allow requests with no origin (e.g. mobile apps or curl/postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    callback(new Error(`CORS block: ${origin} not in whitelist`));
  },
  credentials: true
}));

// Rate limiting middleware
const limiter = rateLimit({
  windowMs: 30 * 1000, // 0.5 minute
  max: 10, // Limit each IP to 10 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);
app.use(cookieParser());

// Middleware
app.use(helmet()); // Set security HTTP headers
app.use(express.json()); // Parse JSON bodies
app.use(xss()); // Prevent XSS attacks

app.use(mongoSanitize()); // Prevent MongoDB operator injection

// API Routes
app.use('/auth', authRouter);
app.use('/me', userRouter);
app.use('/activities', activityRoutes);
app.use('/admin', adminRoutes);

mongoose.connect(process.env.MONGO_URI , {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('MongoDB connected successfully');
})
.catch((err) => {
  console.error('MongoDB connection error:', err);
});


// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});