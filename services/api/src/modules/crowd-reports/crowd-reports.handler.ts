import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  ManualCrowdReportInputSchema,
  RailwayLineSchema,
  type CommuterReportSummary,
  type ManualCrowdReportInput,
} from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import {
  defaultIdempotencyStore,
  extractIdempotencyKey,
  type IdempotencyStore,
} from "../../core/idempotency";
import { parseWithSchema } from "../../core/validation";

const ListReportsQuerySchema = z.object({
  line: RailwayLineSchema.optional(),
  stationCode: z.string().min(2).max(10).optional(),
});

export interface CrowdReportRecord extends CommuterReportSummary {
  ttlEpoch: number;
}

const REPORT_TTL_SECONDS = 6 * 60 * 60; // 6 hours DynamoDB TTL

const mockReportStore: CrowdReportRecord[] = [];

export function listMockReports(filter: {
  line?: z.infer<typeof RailwayLineSchema>;
  stationCode?: string;
}): CrowdReportRecord[] {
  return mockReportStore.filter((r) => {
    if (filter.line && r.line !== filter.line) return false;
    if (filter.stationCode && r.stationCode !== filter.stationCode) return false;
    return true;
  });
}

export function createMockReport(input: ManualCrowdReportInput): CrowdReportRecord {
  const nowMs = Date.now();
  const record: CrowdReportRecord = {
    reportId: `rep-${randomUUID().slice(0, 8)}`,
    line: input.line,
    stationCode: input.stationCode,
    trainCode: input.trainCode,
    coachNumber: input.coachNumber,
    crowdLevel: input.crowdLevel,
    source: "commuter_report",
    confidence: 0.72,
    ...(input.note ? { note: input.note } : {}),
    reportedAtIso: new Date(nowMs).toISOString(),
    ttlEpoch: Math.floor(nowMs / 1000) + REPORT_TTL_SECONDS,
  };
  mockReportStore.unshift(record);
  if (mockReportStore.length > 50) mockReportStore.pop();
  return record;
}

export async function handleListReports(
  ctx: ApiRequestContext,
): Promise<HttpResponse<{ reports: CrowdReportRecord[] }>> {
  return executeApiHandler(ctx, async () => {
    const query = parseWithSchema(ListReportsQuerySchema, ctx.query ?? {}, "reports query");
    return {
      data: {
        reports: listMockReports({
          ...(query.line ? { line: query.line } : {}),
          ...(query.stationCode ? { stationCode: query.stationCode } : {}),
        }),
      },
      isDemoData: true,
    };
  });
}

export async function handleCreateReport(
  ctx: ApiRequestContext,
  idempotencyStore: IdempotencyStore = defaultIdempotencyStore,
): Promise<HttpResponse<{ report: CrowdReportRecord; deduplicated: boolean }>> {
  return executeApiHandler<{ report: CrowdReportRecord; deduplicated: boolean }>(ctx, async () => {
    const input = parseWithSchema(ManualCrowdReportInputSchema, ctx.body, "crowd report");
    const idempotencyKey = extractIdempotencyKey(ctx.headers);

    if (idempotencyKey) {
      const existing = await idempotencyStore.get<CrowdReportRecord>(
        `report:${idempotencyKey}`,
      );
      if (existing) {
        return {
          statusCode: 200,
          data: { report: existing.response, deduplicated: true },
          isDemoData: true,
        };
      }
    }

    const created = createMockReport(input);
    if (idempotencyKey) {
      await idempotencyStore.put(`report:${idempotencyKey}`, created, 3600);
    }

    return {
      statusCode: 201,
      data: { report: created, deduplicated: false },
      isDemoData: true,
    };
  });
}
