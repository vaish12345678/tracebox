// Simple sliding-window in-memory rate limiter for auth & webhook ingestion
export function createRateLimiter({ windowMs = 60_000, max = 120, message = 'Too many requests.' } = {}) {
  const buckets = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of buckets.entries()) {
      if (now > entry.resetAt) buckets.delete(key);
    }
  }, Math.max(windowMs, 30_000)).unref();

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ message });
    }
    next();
  };
}
