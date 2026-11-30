import { AppError } from "../errors/app-error";

interface BucketState {
  count: number;
  resetAtMs: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, BucketState>();

  constructor(
    private readonly maxRequests = 60,
    private readonly windowMs = 60_000,
  ) {}

  public consume(clientKey: string, nowMs = Date.now()): { remaining: number } {
    const existing = this.buckets.get(clientKey);
    if (!existing || nowMs >= existing.resetAtMs) {
      this.buckets.set(clientKey, {
        count: 1,
        resetAtMs: nowMs + this.windowMs,
      });
      return { remaining: Math.max(0, this.maxRequests - 1) };
    }

    if (existing.count >= this.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000));
      throw new AppError(
        "RATE_LIMITED",
        `Rate limit exceeded. Retry after ${retryAfterSec}s.`,
        429,
        { retryAfterSec },
      );
    }

    existing.count += 1;
    return { remaining: Math.max(0, this.maxRequests - existing.count) };
  }
}

export const defaultRateLimiter = new InMemoryRateLimiter(120, 60_000);
