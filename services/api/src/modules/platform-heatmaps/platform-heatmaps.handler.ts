import { z } from "zod";
import { scoreToCrowdLevel } from "@railpulse/constants";
import { RailwayLineSchema, type PlatformCongestionZone } from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";

const HeatmapParamsSchema = z.object({
  stationCode: z.string().min(2).max(10),
  line: RailwayLineSchema.default("WR"),
});

const FOB_ZONES = new Set([3, 8]);

export function buildMockPlatformHeatmap(stationCode: string): {
  stationCode: string;
  zones: PlatformCongestionZone[];
  updatedAtIso: string;
} {
  const scores = [36, 74, 86, 62, 54, 78, 66, 26, 48, 42, 29, 34];
  return {
    stationCode,
    zones: scores.map((score, idx) => ({
      zoneNumber: idx + 1,
      crowdLevel: scoreToCrowdLevel(score),
      densityScore: score,
      hasFobAccess: FOB_ZONES.has(idx + 1),
    })),
    updatedAtIso: new Date().toISOString(),
  };
}

export async function handleGetPlatformHeatmap(
  ctx: ApiRequestContext,
): Promise<
  HttpResponse<{
    stationCode: string;
    zones: PlatformCongestionZone[];
    updatedAtIso: string;
  }>
> {
  return executeApiHandler(ctx, async () => {
    const params = parseWithSchema(
      HeatmapParamsSchema,
      {
        stationCode: ctx.pathParams?.stationCode,
        line: ctx.query?.line,
      },
      "platform heatmap params",
    );
    return {
      data: buildMockPlatformHeatmap(params.stationCode),
      isDemoData: true,
    };
  });
}
