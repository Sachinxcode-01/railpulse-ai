import type {
  ApiErrorCode,
  ApiErrorResponse,
  ApiSuccessResponse,
} from "@railpulse/contracts";

export class AppError extends Error {
  public readonly code: ApiErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ApiErrorCode,
    message: string,
    statusCode = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export function createSuccessResponse<T>(
  data: T,
  requestId: string,
  options?: { isDemoData?: boolean },
): ApiSuccessResponse<T> {
  return {
    ok: true,
    data,
    meta: {
      requestId,
      timestampIso: new Date().toISOString(),
      ...(options?.isDemoData !== undefined ? { isDemoData: options.isDemoData } : {}),
    },
  };
}

export function createErrorResponse(error: unknown, requestId: string): {
  statusCode: number;
  body: ApiErrorResponse;
} {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
        },
        meta: {
          requestId,
          timestampIso: new Date().toISOString(),
        },
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      ok: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected internal error occurred.",
      },
      meta: {
        requestId,
        timestampIso: new Date().toISOString(),
      },
    },
  };
}
