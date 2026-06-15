export interface RateLimitResult {
  readonly allowed: boolean;
  readonly retryAfterMs: number;
}

interface RateLimitBucket {
  readonly resetAt: number;
  readonly count: number;
}

/** Tracks fixed-window request counts for authentication endpoints in memory. */
export class AuthRateLimiter {
  private readonly buckets = new Map<string, RateLimitBucket>();

  /** Creates a limiter with a max request count and fixed window duration. */
  public constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  /** Consumes one request from a bucket and reports whether it remains allowed. */
  public consume(key: string, now = Date.now()): RateLimitResult {
    const current = this.buckets.get(key);

    if (current === undefined || current.resetAt <= now) {
      this.buckets.set(key, {
        count: 1,
        resetAt: now + this.windowMs
      });

      return {
        allowed: true,
        retryAfterMs: this.windowMs
      };
    }

    if (current.count >= this.maxRequests) {
      return {
        allowed: false,
        retryAfterMs: current.resetAt - now
      };
    }

    this.buckets.set(key, {
      ...current,
      count: current.count + 1
    });

    return {
      allowed: true,
      retryAfterMs: current.resetAt - now
    };
  }
}
