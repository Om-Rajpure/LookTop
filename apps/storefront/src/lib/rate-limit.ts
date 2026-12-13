/**
 * Lightweight sliding-window rate limiter keyed by scope + client IP.
 * Protects public API routes (telemetry, order creation, UTR submission) against abuse.
 */
const globalForRateLimit = globalThis as typeof globalThis & {
  __looktopRateLimitBuckets?: Map<string, number[]>;
};

export function checkSlidingWindowRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: true; remaining: number } | { allowed: false; retryAfterSeconds: number } {
  if (!globalForRateLimit.__looktopRateLimitBuckets) {
    globalForRateLimit.__looktopRateLimitBuckets = new Map<string, number[]>();
  }
  const store = globalForRateLimit.__looktopRateLimitBuckets;
  const now = Date.now();
  const windowStart = now - windowMs;

  const existing = (store.get(bucketKey) ?? []).filter((ts) => ts > windowStart);
  if (existing.length >= maxRequests) {
    const oldest = existing[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    store.set(bucketKey, existing);
    return { allowed: false, retryAfterSeconds };
  }

  existing.push(now);
  store.set(bucketKey, existing);

  // Bounded map cleanup to avoid unbounded memory growth under churn
  if (store.size > 5000) {
    for (const [k, list] of store.entries()) {
      const active = list.filter((ts) => ts > windowStart);
      if (active.length === 0) store.delete(k);
      else store.set(k, active);
    }
  }

  return { allowed: true, remaining: Math.max(0, maxRequests - existing.length) };
}
