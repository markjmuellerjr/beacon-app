import rateLimit from "express-rate-limit";
import type { Request } from "express";

/**
 * Tier-based rate limits for the Press API.
 * These are per-minute limits in addition to monthly quotas.
 */
const TIER_LIMITS: Record<string, { windowMs: number; limit: number }> = {
  trial: { windowMs: 60 * 1000, limit: 10 },          // 10 req/min
  basic: { windowMs: 60 * 1000, limit: 60 },          // 60 req/min
  professional: { windowMs: 60 * 1000, limit: 200 },  // 200 req/min
  enterprise: { windowMs: 60 * 1000, limit: 1000 },   // 1000 req/min
};

const DEFAULT_LIMIT = TIER_LIMITS.trial;

/**
 * Rate limiter for Press API endpoints.
 * Uses the API key as the rate limit key and applies tier-based limits.
 */
export const pressRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  limit: (req: Request) => {
    const tier = req.pressAuth?.tier ?? "trial";
    return TIER_LIMITS[tier]?.limit ?? DEFAULT_LIMIT.limit;
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    // Rate limit by API key ID if available, fallback to IP
    return req.pressAuth?.apiKeyId ?? req.ip ?? "unknown";
  },
  handler: (req, res) => {
    const tier = req.pressAuth?.tier ?? "trial";
    res.status(429).json({
      error: "Rate Limit Exceeded",
      message: `Too many requests. ${tier} tier allows ${TIER_LIMITS[tier]?.limit ?? DEFAULT_LIMIT.limit} requests per minute.`,
      retry_after_seconds: 60,
      upgrade_url: tier !== "enterprise" ? "https://beacon.app/press/upgrade" : undefined,
    });
  },
});

/**
 * Stricter rate limiter specifically for media download endpoints.
 */
export const pressDownloadRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  limit: (req: Request) => {
    const tier = req.pressAuth?.tier ?? "trial";
    // Download limits are 1/10th of API limits
    const tierLimit = TIER_LIMITS[tier]?.limit ?? DEFAULT_LIMIT.limit;
    return Math.max(1, Math.floor(tierLimit / 10));
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => {
    return `download:${req.pressAuth?.apiKeyId ?? req.ip ?? "unknown"}`;
  },
  handler: (req, res) => {
    res.status(429).json({
      error: "Rate Limit Exceeded",
      message: "Too many download requests. Please slow down.",
      retry_after_seconds: 60,
    });
  },
});
