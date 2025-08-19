// src/middlewares/rateLimiter.js

import rateLimit from 'express-rate-limit'

export const rateLimiterUsingThirdParty = rateLimit({
  windowMs: 60 * 1000, // 1 minute in milliseconds
  max: 60,
  message: 'You have exceeded the 60 requests in 1 minute limit!',
  headers: true,
  //validate: { xForwardedForHeader: false },
})

export const rateLimiterForLogin = rateLimit({
  windowMs: 60 * 1000, // 1 minute in milliseconds
  max: 60,
  message: 'You have exceeded the 60 requests in 1 minute limit!',
  headers: true,
  //validate: { xForwardedForHeader: false },
})
