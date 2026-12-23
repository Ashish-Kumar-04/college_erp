import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitBucket = "auth" | "admission" | "search" | "upload" | "message";

const LIMITS: Record<RateLimitBucket, { requests: number; windowSec: number }> = {
  auth: { requests: 10, windowSec: 60 },
  admission: { requests: 5, windowSec: 300 },
  search: { requests: 30, windowSec: 60 },
  upload: { requests: 15, windowSec: 60 },
  message: { requests: 20, windowSec: 60 },
};

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

let redisClient: Redis | null = null;
function getRedis(): Redis | null {
  if (redisClient) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  redisClient = new Redis({ url, token });
  return redisClient;
}

export async function checkRateLimit(
  bucket: RateLimitBucket,
  identifier: string
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const cfg = LIMITS[bucket];
  const key = `rl:${bucket}:${identifier}`;
  const redis = getRedis();

  if (redis) {
    // Fixed window consumes only 1-2 commands per check to preserve 500k/mo free tier
    const limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.fixedWindow(cfg.requests, `${cfg.windowSec} s`),
      prefix: "schoolos",
    });
    const res = await limiter.limit(key);
    return { allowed: res.success, remaining: res.remaining, resetAt: res.reset };
  }

  // Local dev in-memory fallback when Upstash env vars are not set
  const now = Date.now();
  const entry = memoryBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    const resetAt = now + cfg.windowSec * 1000;
    memoryBuckets.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: cfg.requests - 1, resetAt };
  }

  entry.count += 1;
  const allowed = entry.count <= cfg.requests;
  return {
    allowed,
    remaining: Math.max(0, cfg.requests - entry.count),
    resetAt: entry.resetAt,
  };
}
