import { Ratelimit, type Duration } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export async function consumeRateLimit(
  prefix: string,
  identifier: string,
  limit: number,
  windowText: Duration
): Promise<boolean> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || '';
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';

  if (!redisUrl || !redisToken) {
    console.warn('[RateLimit] Redis is not configured; request allowed.');
    return true;
  }

  try {
    const ratelimit = new Ratelimit({
      redis: new Redis({ url: redisUrl, token: redisToken }),
      limiter: Ratelimit.slidingWindow(limit, windowText),
      prefix,
    });
    const { success } = await ratelimit.limit(identifier);
    return success;
  } catch {
    console.warn('[RateLimit] Redis error; request allowed.');
    return true;
  }
}
