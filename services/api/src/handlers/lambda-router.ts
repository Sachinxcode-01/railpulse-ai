import { getApiEnv } from "../config/env";
import { AppError } from "../errors/app-error";
import { buildCorsHeaders, executeApiHandler, type ApiRequestContext, type HttpResponse } from "../core/http";
import {
  handleAiScanEstimate,
  handleAnalyzeScannerImage,
  handleCreateScannerUploadUrl,
} from "../modules/ai-scanner/ai-scanner.handler";
import { buildMockTrainOccupancy, handleGetCoachOccupancy } from "../modules/coach-occupancy/coach-occupancy.handler";
import {
  handleCreateReport,
  handleListReports,
  handleUnauthorizedReportMutation,
  listMockReports,
} from "../modules/crowd-reports/crowd-reports.handler";
import {
  handleGetAdminAnalytics,
  handleGetAdminAuditLogs,
  handleModerateReport,
} from "../modules/admin-analytics/admin-analytics.handler";
import {
  handleAdminAuditSummary,
  handleConfirmForgotPassword,
  handleDeleteAccount,
  handleForgotPassword,
  handleGetMe,
  handleGetMyReports,
  handleSignIn,
  handleSignOut,
  handleSignUp,
  handleUpdatePrivacy,
  handleVerifyEmail,
} from "../modules/auth/auth.handler";
import { handleHealthCheck } from "../modules/health/health.handler";
import { handlePlanJourney } from "../modules/journey-planner/journey-planner.handler";
import { buildMockPlatformHeatmap, handleGetPlatformHeatmap } from "../modules/platform-heatmaps/platform-heatmaps.handler";
import { buildMockPredictions, handleGetPredictions } from "../modules/predictions/predictions.handler";
import { handleListLines, handleListStations } from "../modules/railway-services/railway-services.handler";
import { handleGetRecommendations } from "../modules/recommendations/recommendations.handler";
import type { Direction, RailwayLineSchema, ServiceType, StationDashboardResponse } from "@railpulse/contracts";
import type { z } from "zod";

export interface ApiGatewayV2Event {
  requestContext?: {
    requestId?: string;
    http?: {
      method?: string;
      path?: string;
      sourceIp?: string;
    };
  };
  rawPath?: string;
  headers?: Record<string, string | undefined>;
  queryStringParameters?: Record<string, string | undefined>;
  pathParameters?: Record<string, string | undefined>;
  body?: string | null;
}

export interface ApiGatewayV2Result {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

function parseJsonBody(rawBody?: string | null): unknown {
  if (!rawBody) return undefined;
  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new AppError("VALIDATION_ERROR", "Malformed JSON request body.", 400);
  }
}

async function handleStationDashboard(ctx: ApiRequestContext): Promise<HttpResponse<StationDashboardResponse>> {
  return executeApiHandler(ctx, async () => {
    const stationCode = ctx.pathParams?.stationCode ?? "DR";
    const line = (ctx.query?.line ?? "WR") as z.infer<typeof RailwayLineSchema>;
    const direction = (ctx.query?.direction ?? "DOWN") as Direction;
    const serviceType = (ctx.query?.serviceType ?? "Fast") as ServiceType;

    const activeTrain = buildMockTrainOccupancy(`${line.toLowerCase()}-active`, line);
    const heatmap = buildMockPlatformHeatmap(stationCode);
    const predictions = buildMockPredictions({ stationCode, line, direction, serviceType });
    const recentReports = await listMockReports({ line, stationCode });

    return {
      isDemoData: true,
      data: {
        line,
        stationCode,
        direction,
        serviceType,
        dataSourceMode: "demo_adapter",
        activeTrain: { ...activeTrain, direction, serviceType, nextStationCode: stationCode },
        upcomingTrains: predictions,
        platformZones: heatmap.zones,
        recentReports,
        safetyGuidance: [
          "Wait behind the yellow platform safety line until the train comes to a complete halt.",
          "Visible doorway estimates never represent complete interior coach occupancy.",
        ],
        updatedAtIso: new Date().toISOString(),
      },
    };
  });
}

export async function routeApiRequest(ctx: ApiRequestContext): Promise<HttpResponse<unknown>> {
  const method = ctx.method.toUpperCase();
  const path = ctx.path;

  if (method === "OPTIONS") {
    return {
      statusCode: 204,
      headers: buildCorsHeaders(ctx.headers, ctx.requestId),
      body: {
        ok: true,
        data: null,
        meta: {
          requestId: ctx.requestId ?? "preflight",
          timestampIso: new Date().toISOString(),
        },
      },
    };
  }

  if (method === "GET" && (path === "/v1/health" || path === "/health")) {
    return handleHealthCheck(ctx.requestId ?? "health");
  }
  if (method === "GET" && path === "/v1/lines") {
    return handleListLines(ctx);
  }
  if (method === "GET" && path === "/v1/stations") {
    return handleListStations(ctx);
  }
  if (method === "GET" && path === "/v1/reports") {
    return handleListReports(ctx);
  }
  if (method === "POST" && path === "/v1/reports") {
    return handleCreateReport(ctx);
  }
  if ((method === "PUT" || method === "PATCH" || method === "DELETE") && path.startsWith("/v1/reports")) {
    return handleUnauthorizedReportMutation(ctx);
  }
  if (method === "POST" && path === "/v1/scanner/estimate") {
    return handleAiScanEstimate(ctx);
  }
  if (method === "POST" && path === "/v1/scanner/upload-url") {
    return handleCreateScannerUploadUrl(ctx);
  }
  if (method === "POST" && path === "/v1/scanner/analyze") {
    return handleAnalyzeScannerImage(ctx);
  }
  if (method === "POST" && path === "/v1/journeys/plan") {
    return handlePlanJourney(ctx);
  }
  if (method === "POST" && path === "/v1/auth/signup") {
    return handleSignUp(ctx);
  }
  if (method === "POST" && path === "/v1/auth/verify-email") {
    return handleVerifyEmail(ctx);
  }
  if (method === "POST" && path === "/v1/auth/signin") {
    return handleSignIn(ctx);
  }
  if (method === "POST" && path === "/v1/auth/forgot-password") {
    return handleForgotPassword(ctx);
  }
  if (method === "POST" && path === "/v1/auth/confirm-forgot-password") {
    return handleConfirmForgotPassword(ctx);
  }
  if (method === "POST" && path === "/v1/auth/signout") {
    return handleSignOut(ctx);
  }
  if (method === "GET" && path === "/v1/auth/me") {
    return handleGetMe(ctx);
  }
  if (method === "GET" && path === "/v1/auth/reports") {
    return handleGetMyReports(ctx);
  }
  if (method === "PATCH" && path === "/v1/auth/privacy") {
    return handleUpdatePrivacy(ctx);
  }
  if (method === "DELETE" && path === "/v1/auth/account") {
    return handleDeleteAccount(ctx);
  }
  if (method === "GET" && path === "/v1/admin/audit-summary") {
    return handleAdminAuditSummary(ctx);
  }
  if (method === "GET" && path === "/v1/admin/analytics") {
    return handleGetAdminAnalytics(ctx);
  }
  if (method === "POST" && path === "/v1/admin/moderation") {
    return handleModerateReport(ctx);
  }
  if (method === "GET" && path === "/v1/admin/audit-logs") {
    return handleGetAdminAuditLogs(ctx);
  }

  const stationDashboardMatch = /^\/v1\/stations\/([^/]+)\/dashboard$/.exec(path);
  if (method === "GET" && stationDashboardMatch) {
    return handleStationDashboard({
      ...ctx,
      pathParams: { ...ctx.pathParams, stationCode: stationDashboardMatch[1] },
    });
  }

  const heatmapMatch = /^\/v1\/stations\/([^/]+)\/heatmap$/.exec(path);
  if (method === "GET" && heatmapMatch) {
    return handleGetPlatformHeatmap({
      ...ctx,
      pathParams: { ...ctx.pathParams, stationCode: heatmapMatch[1] },
    });
  }

  const predictionsMatch = /^\/v1\/stations\/([^/]+)\/predictions$/.exec(path);
  if (method === "GET" && predictionsMatch) {
    return handleGetPredictions({
      ...ctx,
      pathParams: { ...ctx.pathParams, stationCode: predictionsMatch[1] },
    });
  }

  const coachesMatch = /^\/v1\/trains\/([^/]+)\/coaches$/.exec(path);
  if (method === "GET" && coachesMatch) {
    return handleGetCoachOccupancy({
      ...ctx,
      pathParams: { ...ctx.pathParams, trainId: coachesMatch[1] },
    });
  }

  const recsMatch = /^\/v1\/trains\/([^/]+)\/recommendations$/.exec(path);
  if (method === "GET" && recsMatch) {
    return handleGetRecommendations({
      ...ctx,
      pathParams: { ...ctx.pathParams, trainId: recsMatch[1] },
    });
  }

  return executeApiHandler(ctx, async () => {
    throw new AppError("NOT_FOUND", `Route not found: ${method} ${path}`, 404);
  });
}

export async function handler(event: ApiGatewayV2Event): Promise<ApiGatewayV2Result> {
  // Ensure environment variables are validated at cold start
  getApiEnv();

  const method = event.requestContext?.http?.method ?? "GET";
  const path = event.rawPath ?? event.requestContext?.http?.path ?? "/v1/health";

  let parsedBody: unknown;
  try {
    parsedBody = parseJsonBody(event.body);
  } catch (err) {
    const res = await executeApiHandler(
      {
        method,
        path,
        ...(event.headers ? { headers: event.headers } : {}),
        ...(event.requestContext?.requestId ? { requestId: event.requestContext.requestId } : {}),
      },
      async () => {
        throw err;
      },
    );
    return {
      statusCode: res.statusCode,
      headers: res.headers,
      body: JSON.stringify(res.body),
    };
  }

  const res = await routeApiRequest({
    method,
    path,
    ...(event.headers ? { headers: event.headers } : {}),
    ...(event.queryStringParameters ? { query: event.queryStringParameters } : {}),
    ...(event.pathParameters ? { pathParams: event.pathParameters } : {}),
    ...(event.requestContext?.http?.sourceIp ? { sourceIp: event.requestContext.http.sourceIp } : {}),
    ...(event.requestContext?.requestId ? { requestId: event.requestContext.requestId } : {}),
    body: parsedBody,
  });

  return {
    statusCode: res.statusCode,
    headers: res.headers,
    body: JSON.stringify(res.body),
  };
}
