import { httpError } from "../utils/helpers.js";

/**
 * Tiny in-memory fixed-window rate limiter.
 *
 * This is suitable for a single shop server. If the API is ever deployed as
 * multiple instances, replace this with a shared Redis-backed limiter so each
 * instance does not keep its own counter.
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 20,
  message = "Too many requests.",
} = {}) {
  const buckets = new Map();

  return function rateLimiter(req, _res, next) {
    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    let bucket = buckets.get(key);

    if (!bucket || now - bucket.start >= windowMs) {
      bucket = { start: now, count: 0 };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    if (bucket.count > max) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - bucket.start)) / 1000));
      return next(
        httpError(429, `${message} Please try again in about ${retryAfter} seconds.`)
      );
    }

    // Keep the map from growing forever on a long-running server.
    if (buckets.size > 5000) {
      for (const [bucketKey, value] of buckets) {
        if (now - value.start >= windowMs) buckets.delete(bucketKey);
      }
    }

    return next();
  };
}
