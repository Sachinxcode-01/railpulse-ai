import { z } from "zod";
import {
  ManualCrowdReportInputSchema,
  RailwayLineSchema,
  type AggregatedCoachSnapshot,
  type ManualCrowdReportInput,
} from "@railpulse/contracts";
import { AppError } from "../../errors/app-error";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { extractIdempotencyKey } from "../../core/idempotency";
import { parseWithSchema } from "../../core/validation";
import {
  DynamoDbCrowdReportsRepository,
  defaultCrowdReportsRepository,
  type CrowdReportRecord,
  type CrowdReportsRepository,
} from "./crowd-reports.repository";
import { resolveAuthService } from "../auth/cognito-auth.service";
import { extractBearerToken, requireRole, resolveAuthPrincipal } from "../auth/jwt-verifier";

const ListReportsQuerySchema = z.object({
  line: RailwayLineSchema.optional(),
  stationCode: z.string().min(2).max(10).optional(),
  includeSimulated: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

function resolveRepository(override?: CrowdReportsRepository): CrowdReportsRepository {
  if (override) return override;
  const reportsTable = process.env.CROWD_REPORTS_TABLE;
  const occupancyTable = process.env.COACH_OCCUPANCY_TABLE;
  const idempotencyTable = process.env.IDEMPOTENCY_TABLE;

  if (reportsTable && occupancyTable && idempotencyTable) {
    return new DynamoDbCrowdReportsRepository(
      reportsTable,
      occupancyTable,
      idempotencyTable,
    );
  }
  return defaultCrowdReportsRepository;
}

function validateObservationTimestamp(observedAtIso?: string): void {
  if (!observedAtIso) return;
  const ts = Date.parse(observedAtIso);
  const now = Date.now();
  if (Number.isNaN(ts)) {
    throw new AppError("VALIDATION_ERROR", "Invalid observation timestamp.", 400);
  }
  if (ts - now > 2 * 60_000) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Observation timestamp cannot be in the future.",
      400,
    );
  }
  if (now - ts > 60 * 60_000) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Observation timestamp is older than 60 minutes and cannot be accepted as current.",
      400,
    );
  }
}

export async function listMockReports(filter: {
  line?: z.infer<typeof RailwayLineSchema>;
  stationCode?: string;
}): Promise<CrowdReportRecord[]> {
  return defaultCrowdReportsRepository.listObservations({
    ...filter,
    includeSimulated: false,
  });
}

export async function createMockReport(
  input: ManualCrowdReportInput,
): Promise<CrowdReportRecord> {
  const res = await defaultCrowdReportsRepository.saveObservationAndAggregate({ input });
  return res.report;
}

export async function handleListReports(
  ctx: ApiRequestContext,
  repository?: CrowdReportsRepository,
): Promise<HttpResponse<{ reports: CrowdReportRecord[] }>> {
  return executeApiHandler(ctx, async () => {
    const query = parseWithSchema(ListReportsQuerySchema, ctx.query ?? {}, "reports query");
    const repo = resolveRepository(repository);
    const reports = await repo.listObservations({
      ...(query.line ? { line: query.line } : {}),
      ...(query.stationCode ? { stationCode: query.stationCode } : {}),
      includeSimulated: query.includeSimulated,
    });
    return {
      data: { reports },
      isDemoData: query.includeSimulated,
    };
  });
}

export async function handleCreateReport(
  ctx: ApiRequestContext,
  repository?: CrowdReportsRepository,
): Promise<
  HttpResponse<{
    report: CrowdReportRecord;
    aggregatedSnapshot: AggregatedCoachSnapshot;
    deduplicated: boolean;
  }>
> {
  return executeApiHandler<{
    report: CrowdReportRecord;
    aggregatedSnapshot: AggregatedCoachSnapshot;
    deduplicated: boolean;
  }>(ctx, async () => {
    const input = parseWithSchema(ManualCrowdReportInputSchema, ctx.body, "crowd report");
    validateObservationTimestamp(input.observedAtIso);

    const hasAuthHeader = extractBearerToken(ctx.headers) !== null;
    const cognitoRequired = Boolean(process.env.COGNITO_USER_POOL_ID) && !input.isSimulated;
    let boundSessionId = input.sessionId;

    if (hasAuthHeader || cognitoRequired) {
      const authService = resolveAuthService();
      const jwksOverride = authService.getJwks();
      const principal = await resolveAuthPrincipal(ctx.headers, {
        ...(jwksOverride ? { jwksOverride } : {}),
        isRevoked: (t) => authService.isTokenRevoked(t),
        ...(authService.mode === "local_dev"
          ? {
            userPoolId: process.env.COGNITO_USER_POOL_ID ?? "local-pool",
            clientId: process.env.COGNITO_CLIENT_ID ?? "local-client",
          }
          : {}),
      });
      const verified = requireRole(principal, ["commuter", "administrator"]);
      boundSessionId = verified.sub;
    }

    const repo = resolveRepository(repository);
    const idempotencyKey = extractIdempotencyKey(ctx.headers);
    const result = await repo.saveObservationAndAggregate({
      input: boundSessionId ? { ...input, sessionId: boundSessionId } : input,
      idempotencyKey,
    });

    return {
      statusCode: result.deduplicated ? 200 : 201,
      data: result,
      isDemoData: result.report.isSimulated,
    };
  });
}

export async function handleUnauthorizedReportMutation(
  ctx: ApiRequestContext,
): Promise<HttpResponse<never>> {
  return executeApiHandler(ctx, async () => {
    throw new AppError(
      "FORBIDDEN",
      "Direct modification or deletion of submitted crowd observations is not permitted.",
      403,
    );
  });
}

export type { CrowdReportRecord, CrowdReportsRepository } from "./crowd-reports.repository";
