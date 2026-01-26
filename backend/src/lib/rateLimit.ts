import rateLimit from "express-rate-limit";

export const rateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const deviceId = req.header("X-Device-Id");
    // Safety: rate limit by a pseudonymous device id when present.
    return deviceId ?? req.ip ?? "unknown";
  },
});
