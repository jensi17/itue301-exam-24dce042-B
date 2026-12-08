const rateLimit = require('express-rate-limit');

// Brute-force protection for login/register: 100 attempts per 15 minutes per IP (override with AUTH_RATE_LIMIT).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again later.' },
});

module.exports = authLimiter;
