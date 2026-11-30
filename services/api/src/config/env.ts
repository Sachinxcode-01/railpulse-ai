import { ApiEnvSchema, parseEnv, type ApiEnv } from "@railpulse/validation";

let cachedEnv: ApiEnv | null = null;

export function getApiEnv(raw: Record<string, string | undefined> = process.env): ApiEnv {
  if (raw === process.env && cachedEnv) {
    return cachedEnv;
  }
  const parsed = parseEnv(ApiEnvSchema, raw, "api");
  if (raw === process.env) {
    cachedEnv = parsed;
  }
  return parsed;
}
