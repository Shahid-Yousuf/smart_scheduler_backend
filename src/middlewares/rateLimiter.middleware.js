const rateLimit = require('express-rate-limit');
const { errorResponse } = require('../utils/responseFormatter');

/**
 * Rate limiter specifically for authentication endpoints (login, register).
 * Limits IP addresses to 15 requests per 15 minutes.
 */
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 requests per `window`
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req, res) => {
    res.status(429).json(
      errorResponse('Too many requests from this IP. Please try again after 15 minutes.')
    );
  },
});

module.exports = {
  authRateLimiter,
};
