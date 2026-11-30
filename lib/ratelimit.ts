import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis/cloudflare';

type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
};

type LimiterLike = {
  limit: (identifier: string) => Promise<RateLimitResult>;
};

// Initialize Redis if the environment variables are available
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

/**
 * Fallback empty rate limiter if variables are missing or Redis is unreachable
 */
const fallbackResult = (): RateLimitResult => ({
  success: true,
  limit: 10,
  remaining: 9,
  reset: Date.now() + 10000,
});

let redisCooldownUntil = 0;

function withFailOpen(limiter: Ratelimit | null, label: string): LimiterLike {
  if (!limiter) {
    return { limit: async () => fallbackResult() };
  }
  return {
    limit: async (identifier: string) => {
      if (Date.now() < redisCooldownUntil) {
        return fallbackResult();
      }
      try {
        const timeoutPromise = new Promise<RateLimitResult>((resolve) =>
          setTimeout(() => {
            redisCooldownUntil = Date.now() + 60_000;
            console.warn(`[RateLimit:${label}] Redis timed out (>1s), failing open for 60s.`);
            resolve(fallbackResult());
          }, 1000)
        );
        return await Promise.race([limiter.limit(identifier), timeoutPromise]);
      } catch (err) {
        redisCooldownUntil = Date.now() + 60_000;
        console.warn(`[RateLimit:${label}] Redis unreachable, failing open for 60s:`, err instanceof Error ? err.message : err);
        return fallbackResult();
      }
    },
  };
}

/**
 * General API Limiter: 50 requests per 10 seconds per IP.
 * Used for standard API endpoints like /api/analytics
 */
export const rateLimitAPI = withFailOpen(
  redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(50, '10 s'),
        analytics: true,
        prefix: '@upstash/ratelimit/api',
      })
    : null,
  'api'
);

/**
 * Authentication Limiter: Strict limit of 5 requests per 10 seconds.
 * Used for /login, /register, and sensitive auth routes to prevent brute-force attacks.
 */
export const rateLimitAuth = withFailOpen(
  redis
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, '10 s'),
        analytics: true,
        prefix: '@upstash/ratelimit/auth',
      })
    : null,
  'auth'
);
