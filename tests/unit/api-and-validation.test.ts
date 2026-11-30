import { describe, expect, it } from "vitest";
import { ApiEnvSchema, EnvValidationError, parseEnv } from "../../packages/validation/src/index";
import {
  AppError,
  createErrorResponse,
  createSuccessResponse,
  handleHealthCheck,
} from "../../services/api/src/index";

describe("@railpulse/validation", () => {
  it("parses valid API environment defaults", () => {
    const env = parseEnv(ApiEnvSchema, {}, "api-test");
    expect(env.AWS_REGION).toBe("ap-south-1");
    expect(env.DYNAMODB_TABLE_PREFIX).toBe("railpulse-dev");
  });

  it("throws EnvValidationError on invalid LOG_LEVEL", () => {
    expect(() =>
      parseEnv(ApiEnvSchema, { LOG_LEVEL: "verbose" }, "api-test"),
    ).toThrow(EnvValidationError);
  });
});

describe("@railpulse/api foundation", () => {
  it("returns structured health check response", () => {
    const res = handleHealthCheck("req-123");
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.ok) {
      expect(res.body.data.service).toBe("@railpulse/api");
      expect(res.body.data.status).toBe("healthy");
      expect(res.body.meta.requestId).toBe("req-123");
    }
  });

  it("formats AppError into structured ApiErrorResponse", () => {
    const err = new AppError("VALIDATION_ERROR", "Invalid station code", 400, {
      field: "stationCode",
    });
    const out = createErrorResponse(err, "req-400");
    expect(out.statusCode).toBe(400);
    expect(out.body.ok).toBe(false);
    expect(out.body.error.code).toBe("VALIDATION_ERROR");
    expect(out.body.error.details).toEqual({ field: "stationCode" });
  });

  it("masks unknown errors as INTERNAL_ERROR", () => {
    const out = createErrorResponse(new Error("db socket closed"), "req-500");
    expect(out.statusCode).toBe(500);
    expect(out.body.error.code).toBe("INTERNAL_ERROR");
    expect(out.body.error.message).toBe("An unexpected internal error occurred.");
  });

  it("wraps success payloads with request metadata", () => {
    const out = createSuccessResponse({ ok: 1 }, "req-ok", { isDemoData: true });
    expect(out.ok).toBe(true);
    expect(out.meta.isDemoData).toBe(true);
  });
});
