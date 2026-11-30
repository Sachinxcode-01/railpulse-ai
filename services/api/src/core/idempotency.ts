export interface IdempotencyRecord<T = unknown> {
  key: string;
  response: T;
  expiresAtMs: number;
}

export interface IdempotencyStore {
  get<T>(key: string): Promise<IdempotencyRecord<T> | null>;
  put<T>(key: string, response: T, ttlSeconds: number): Promise<void>;
}

export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly records = new Map<string, IdempotencyRecord>();

  public async get<T>(key: string): Promise<IdempotencyRecord<T> | null> {
    const entry = this.records.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAtMs) {
      this.records.delete(key);
      return null;
    }
    return entry as IdempotencyRecord<T>;
  }

  public async put<T>(key: string, response: T, ttlSeconds: number): Promise<void> {
    this.records.set(key, {
      key,
      response,
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    });
  }
}

export const defaultIdempotencyStore = new InMemoryIdempotencyStore();

export function extractIdempotencyKey(
  headers?: Record<string, string | undefined>,
): string | null {
  if (!headers) return null;
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === "idempotency-key" && v && v.trim().length > 0) {
      return v.trim().slice(0, 128);
    }
  }
  return null;
}
