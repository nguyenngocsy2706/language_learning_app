const rateLimit = require('express-rate-limit');

// Limit for auth endpoints (login/register) to prevent brute-force
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // limit each IP to 20 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many requests from this IP, please try again later.'
    }
});

// Slightly higher limit for AI endpoints but still protective
const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 200, // 200 requests per IP per hour
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'AI requests rate limit exceeded, please wait and try again.'
    }
});

// Generic limiter (optional) for other API endpoints
const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 120,
    standardHeaders: true,
    legacyHeaders: false
});

module.exports = {
    authLimiter,
    aiLimiter,
    apiLimiter
};
