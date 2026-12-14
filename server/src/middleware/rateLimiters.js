import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

function limiter(windowMinutes, limit, message) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit: env.isTest ? 10_000 : limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { message } },
  });
}

export const authLimiter = limiter(15, 20, 'Too many login attempts. Please try again in a few minutes.');
export const submissionLimiter = limiter(60, 30, 'Too many complaints submitted. Please try again later.');
export const analysisLimiter = limiter(10, 40, 'Too many analysis requests. Please wait a moment.');
export const apiLimiter = limiter(15, 1000, 'Too many requests. Please slow down.');
export const smsTestLimiter = limiter(60, 5, 'Too many test messages. Please try again later.');
