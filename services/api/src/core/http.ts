import type { ApiResponse } from "@railpulse/contracts";
import { createErrorResponse, createSuccessResponse } from "../errors/app-error";
import { logStructured, resolveCorrelationId } from "./correlation";
import { defaultRateLimiter } from "./throttling";

export interface ApiRequestContext {
  method: string;
  path: string;
  headers?: Record<string, string | undefined>;
  query?: Record<string, string | undefined>;
  pathParams?: Record<string, string | undefined>;
  body?: unknown;
  sourceIp?: string;
  requestId?: string;
}

export interface HttpResponse<T = unknown> {
  statusCode: number;
  headers: Record<string, string>;
  body: ApiResponse<T>;
}

const ALLOWED_ORIGINS = new Set<string>([
  "http://localhost:3000",
  "https://railpulse.in",
  "https://app.railpulse.in",
]);

export function buildCorsHeaders(
  headers?: Record<string, string | undefined>,
  correlationId?: string,
): Record<string, string> {
  const originEntry = headers
    ? Object.entries(headers).find(([k]) => k.toLowerCase() === "origin")
    : undefined;
  const origin = originEntry?.[1];
  const allowedOrigin =
    origin && ALLOWED_ORIGINS.has(origin) ? origin : "http://localhost:3000";

  return {
    "content-type": "application/json",
    "access-control-allow-origin": allowedOrigin,
    "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "access-control-allow-headers": "content-type,authorization,x-correlation-id,idempotency-key",
    vary: "Origin",
    ...(correlationId ? { "x-correlation-id": correlationId } : {}),
  };
}

export async function executeApiHandler<T>(
  ctx: ApiRequestContext,
  handler: (correlationId: string) => Promise<{ data: T; statusCode?: number; isDemoData?: boolean }>,
): Promise<HttpResponse<T>> {
  const correlationId = resolveCorrelationId(ctx.headers, ctx.requestId);
  const responseHeaders = buildCorsHeaders(ctx.headers, correlationId);

  try {
    defaultRateLimiter.consume(ctx.sourceIp ?? "anonymous");
    const result = await handler(correlationId);
    logStructured("info", "api_request_succeeded", {
      correlationId,
      method: ctx.method,
      path: ctx.path,
      statusCode: result.statusCode ?? 200,
    });
    return {
      statusCode: result.statusCode ?? 200,
      headers: responseHeaders,
      body: createSuccessResponse(
        result.data,
        correlationId,
        result.isDemoData !== undefined ? { isDemoData: result.isDemoData } : undefined,
      ),
    };
  } catch (err) {
    const { statusCode, body } = createErrorResponse(err, correlationId);
    logStructured(statusCode >= 500 ? "error" : "warn", "api_request_failed", {
      correlationId,
      method: ctx.method,
      path: ctx.path,
      statusCode,
      errorCode: body.error.code,
    });
    return {
      statusCode,
      headers: responseHeaders,
      body,
    };
  }
}
