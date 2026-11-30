import {
  AdminAnalyticsRangeSchema,
  AdminDataScopeSchema,
  ModerationActionRequestSchema,
  type AdminAnalyticsOverview,
  type ModerationAuditRecord,
} from "@railpulse/contracts";
import { z } from "zod";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import { resolveAuthService, type AuthService } from "../auth/cognito-auth.service";
import { requireRole, resolveAuthPrincipal } from "../auth/jwt-verifier";
import {
  defaultCrowdReportsRepository,
  type CrowdReportsRepository,
} from "../crowd-reports/crowd-reports.repository";
import { computeAdminAnalyticsOverview } from "./admin-analytics.engine";
import {
  defaultModerationAuditStore,
  type InMemoryModerationAuditStore,
} from "./moderation-audit.store";

const AnalyticsQuerySchema = z.object({
  range: AdminAnalyticsRangeSchema.default("7d"),
  dataScope: AdminDataScopeSchema.default("real_only"),
});

function buildJwtOptions(authService: AuthService) {
  const jwksOverride = authService.getJwks();
  return {
    ...(jwksOverride ? { jwksOverride } : {}),
    isRevoked: (token: string) => authService.isTokenRevoked(token),
    ...(authService.mode === "local_dev"
      ? {
          userPoolId: process.env.COGNITO_USER_POOL_ID ?? "local-pool",
          clientId: process.env.COGNITO_CLIENT_ID ?? "local-client",
        }
      : {}),
  };
}

export async function handleGetAdminAnalytics(
  ctx: ApiRequestContext,
  authOverride?: AuthService,
  repoOverride?: CrowdReportsRepository,
  auditStoreOverride?: InMemoryModerationAuditStore,
): Promise<HttpResponse<AdminAnalyticsOverview>> {
  return executeApiHandler(ctx, async () => {
    const authService = resolveAuthService(authOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, buildJwtOptions(authService));
    requireRole(principal, ["administrator"]);

    const query = parseWithSchema(AnalyticsQuerySchema, ctx.query ?? {}, "admin analytics query");
    const repo = repoOverride ?? defaultCrowdReportsRepository;
    const auditStore = auditStoreOverride ?? defaultModerationAuditStore;

    const allRecords = await repo.listObservations({});
    const overview = computeAdminAnalyticsOverview({
      allRecords,
      range: query.range,
      dataScope: query.dataScope,
      auditStore,
    });

    return {
      statusCode: 200,
      isDemoData: overview.isDemoData,
      data: overview,
    };
  });
}

export async function handleModerateReport(
  ctx: ApiRequestContext,
  authOverride?: AuthService,
  auditStoreOverride?: InMemoryModerationAuditStore,
): Promise<HttpResponse<ModerationAuditRecord>> {
  return executeApiHandler(ctx, async () => {
    const authService = resolveAuthService(authOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, buildJwtOptions(authService));
    const admin = requireRole(principal, ["administrator"]);

    const input = parseWithSchema(ModerationActionRequestSchema, ctx.body, "moderation action");
    const auditStore = auditStoreOverride ?? defaultModerationAuditStore;

    const record = auditStore.recordModeration({
      reportId: input.reportId,
      action: input.action,
      reason: input.reason,
      moderatorSub: admin.sub,
      moderatorEmail: admin.email,
    });

    return {
      statusCode: 200,
      data: record,
    };
  });
}

export async function handleGetAdminAuditLogs(
  ctx: ApiRequestContext,
  authOverride?: AuthService,
  auditStoreOverride?: InMemoryModerationAuditStore,
): Promise<HttpResponse<ModerationAuditRecord[]>> {
  return executeApiHandler(ctx, async () => {
    const authService = resolveAuthService(authOverride);
    const principal = await resolveAuthPrincipal(ctx.headers, buildJwtOptions(authService));
    requireRole(principal, ["administrator"]);

    const auditStore = auditStoreOverride ?? defaultModerationAuditStore;
    return {
      statusCode: 200,
      data: auditStore.listAuditLogs(50),
    };
  });
}
