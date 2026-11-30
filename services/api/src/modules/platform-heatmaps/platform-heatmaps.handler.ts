import { z } from "zod";
import { getPlatformZones, scoreToCrowdLevel } from "@railpulse/constants";
import {
  RakeLengthSchema,
  RailwayLineSchema,
  type PlatformCongestionZone,
  type PlatformHeatmapResponse,
  type RakeLength,
} from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import {
  aggregateCoachObservations,
  type IndividualCrowdObservation,
} from "../crowd-reports/aggregation-engine";
import {
  DynamoDbCrowdReportsRepository,
  defaultCrowdReportsRepository,
  type CrowdReportsRepository,
} from "../crowd-reports/crowd-reports.repository";

const HeatmapParamsSchema = z.object({
  stationCode: z.string().min(2).max(10),
  line: RailwayLineSchema.default("WR"),
  zoneCount: RakeLengthSchema.default(12),
  includeSimulated: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

function resolveReportsRepository(override?: CrowdReportsRepository): CrowdReportsRepository {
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

  export function buildMockPlatformHeatmap(
    stationCode: string,
    line: z.infer<typeof RailwayLineSchema> = "WR",
    zoneCount: RakeLength = 12,
  ): PlatformHeatmapResponse {
    const zoneDefs = getPlatformZones(zoneCount);
    const scores = [36, 74, 86, 62, 54, 78, 66, 26, 48, 42, 29, 34, 58, 44, 31];
    const nowIso = new Date().toISOString();

    const zones: PlatformCongestionZone[] = zoneDefs.map((def, idx) => {
      const score = scores[idx % scores.length] ?? 45;
      return {
        zoneNumber: def.zoneNumber,
        crowdLevel: scoreToCrowdLevel(score),
        densityScore: score,
        hasFobAccess: def.hasFobAccess,
        reportCount: (idx % 4) + 1,
        confidence: 0.81,
        updatedAtIso: nowIso,
        informationKind: "simulated",
      };
    });

    return {
      stationCode,
      line,
      zoneCount,
      observedZoneCount: zoneCount,
      coverageRatio: 1,
      stationWideReliability: "multi_zone",
      isSchematicDiagram: true,
      isDemoData: true,
      zones,
      updatedAtIso: nowIso,
      methodologyNote:
        "DEMO SIMULATION: Schematic platform-zone diagram for UI evaluation. Not a verified physical station layout.",
    };
  }

  export function buildAggregatedPlatformHeatmap(params: {
    stationCode: string;
    line: z.infer<typeof RailwayLineSchema>;
    zoneCount: RakeLength;
    observations: readonly IndividualCrowdObservation[];
    includeSimulated: boolean;
    nowMs?: number;
  }): PlatformHeatmapResponse {
    const nowMs = params.nowMs ?? Date.now();
    const zoneDefs = getPlatformZones(params.zoneCount);

    const zones: PlatformCongestionZone[] = zoneDefs.map((def) => {
      const zoneObs = params.observations.filter((o) => o.coachNumber === def.zoneNumber);
      const agg = aggregateCoachObservations(zoneObs, {
        trainCode: `${params.stationCode}-PLATFORM`,
        coachNumber: def.zoneNumber,
        includeSimulated: params.includeSimulated,
        nowMs,
      });

      return {
        zoneNumber: def.zoneNumber,
        crowdLevel: agg.crowdLevel,
        densityScore: agg.densityScore,
        hasFobAccess: def.hasFobAccess,
        reportCount: agg.observationCount,
        confidence: agg.confidence,
        ...(agg.observationCount > 0 ? { updatedAtIso: agg.updatedAtIso } : {}),
        informationKind: agg.informationKind,
      };
    });

    const observedZoneCount = zones.filter((z) => z.crowdLevel !== "unknown").length;
    const coverageRatio = Number((observedZoneCount / params.zoneCount).toFixed(2));
    const stationWideReliability =
      observedZoneCount === 0
        ? "none"
        : observedZoneCount === 1
          ? "partial_single_zone"
          : coverageRatio < 0.5
            ? "sparse"
            : "multi_zone";

    const methodologyNote =
      observedZoneCount === 0
        ? "Schematic diagram only. No recent zone observations recorded for this station."
        : observedZoneCount === 1
          ? "Schematic diagram only. Only 1 platform zone has been observed — this does NOT represent station-wide platform congestion."
          : `Schematic diagram only. ${observedZoneCount} of ${params.zoneCount} zones observed; unobserved zones remain Unknown.`;

    return {
      stationCode: params.stationCode,
      line: params.line,
      zoneCount: params.zoneCount,
      observedZoneCount,
      coverageRatio,
      stationWideReliability,
      isSchematicDiagram: true,
      isDemoData: params.includeSimulated,
      zones,
      updatedAtIso: new Date(nowMs).toISOString(),
      methodologyNote,
    };
  }

  export async function handleGetPlatformHeatmap(
    ctx: ApiRequestContext,
    repository ?: CrowdReportsRepository,
): Promise < HttpResponse < PlatformHeatmapResponse >> {
      return executeApiHandler(ctx, async () => {
        const params = parseWithSchema(
          HeatmapParamsSchema,
          {
            stationCode: ctx.pathParams?.stationCode,
            line: ctx.query?.line,
            zoneCount: ctx.query?.zoneCount ? Number(ctx.query.zoneCount) : undefined,
            includeSimulated: ctx.query?.includeSimulated,
          },
          "platform heatmap params",
        );

        const repo = resolveReportsRepository(repository);
        const records = await repo.listObservations({
          line: params.line,
          stationCode: params.stationCode,
          includeSimulated: params.includeSimulated,
        });

        // If explicitly requesting simulated demo and no custom demo reports were submitted yet, return full demo schematic
        if (params.includeSimulated && records.length === 0) {
          const demo = buildMockPlatformHeatmap(params.stationCode, params.line, params.zoneCount);
          return { data: demo, isDemoData: true };
        }

        const mapped: IndividualCrowdObservation[] = records.map((r) => ({
          reportId: r.reportId,
          trainCode: r.trainCode,
          coachNumber: r.platformZone ?? r.coachNumber,
          crowdLevel: r.crowdLevel === "unknown" ? "moderate" : r.crowdLevel,
          source: r.source,
          ...(r.imageQualityScore !== undefined ? { imageQualityScore: r.imageQualityScore } : {}),
          observedAtIso: r.reportedAtIso,
          isSimulated: r.isSimulated,
        }));

        const heatmap = buildAggregatedPlatformHeatmap({
          stationCode: params.stationCode,
          line: params.line,
          zoneCount: params.zoneCount,
          observations: mapped,
          includeSimulated: params.includeSimulated,
        });

        return {
          data: heatmap,
          isDemoData: heatmap.isDemoData,
        };
      });
    }
