import { randomUUID } from "node:crypto";

export function resolveCorrelationId(
  headers?: Record<string, string | undefined>,
  fallbackRequestId?: string,
): string {
  if (headers) {
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === "x-correlation-id" && value && value.trim().length > 0) {
        return value.trim().slice(0, 128);
      }
    }
  }
  return fallbackRequestId && fallbackRequestId.trim().length > 0
    ? fallbackRequestId
    : randomUUID();
}

export function logStructured(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  context: Record<string, unknown> & { correlationId: string },
): void {
  const entry = {
    timestampIso: new Date().toISOString(),
    level,
    message,
    ...context,
  };
  if (level === "error") {
    console.error(JSON.stringify(entry));
  } else if (level === "warn") {
    console.warn(JSON.stringify(entry));
  } else {
    console.info(JSON.stringify(entry));
  }
}
