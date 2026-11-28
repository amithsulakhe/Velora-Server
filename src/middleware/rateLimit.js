const buckets = new Map();

export function rateLimit({ windowMs, max, key }) {
  return (req, res, next) => {
    const id = key(req);
    const now = Date.now();
    const recent = (buckets.get(id) || []).filter((stamp) => now - stamp < windowMs);
    if (recent.length >= max) {
      return res.status(429).json({ error: 'Too many requests. Please wait a moment.', code: 'RATE_LIMIT' });
    }
    recent.push(now);
    buckets.set(id, recent);
    return next();
  };
}
