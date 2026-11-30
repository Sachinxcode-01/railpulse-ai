import type { ApiResponse, HealthStatus } from "@railpulse/contracts";
import { getApiEnv } from "../../config/env";
import { createErrorResponse, createSuccessResponse } from "../../errors/app-error";

export interface HttpResponse<T> {
  statusCode: number;
  headers: Record<string, string>;
  body: ApiResponse<T>;
}

export function handleHealthCheck(requestId = "health-local"): HttpResponse<HealthStatus> {
  try {
    const env = getApiEnv();
    return {
      statusCode: 200,
      headers: { "content-type": "application/json" },
      body: createSuccessResponse<HealthStatus>(
        {
          service: "@railpulse/api",
          status: "healthy",
          version: "0.1.0",
          region: env.AWS_REGION,
        },
        requestId,
      ),
    };
  } catch (err) {
    const { statusCode, body } = createErrorResponse(err, requestId);
    return {
      statusCode,
      headers: { "content-type": "application/json" },
      body,
    };
  }
}
