import { z } from "zod";
import { scoreToCrowdLevel, type CoachCategory, type RailwayLineId } from "@railpulse/constants";
import { RailwayLineSchema, type TrainRadarSnapshot } from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";

const CoachOccupancyParamsSchema = z.object({
  trainId: z.string().min(1).max(64),
  line: RailwayLineSchema.default("WR"),
});

const DEFAULT_12_COACH_LAYOUT: readonly CoachCategory[] = [
  "luggage",
  "general",
  "ladies",
  "general",
  "first_class",
  "general",
  "general",
  "divyangjan",
  "first_class",
  "ladies",
  "general",
  "luggage",
];

export function buildMockTrainOccupancy(
  trainId: string,
  line: RailwayLineId,
): TrainRadarSnapshot {
  const scores = [40, 76, 52, 85, 59, 82, 70, 24, 50, 46, 28, 34];
  const nowIso = new Date().toISOString();

  return {
    trainId,
    trainCode: `${line}-${trainId.slice(-5).toUpperCase()} FAST`,
    line,
    serviceType: "Fast",
    direction: "DOWN",
    originCode: line === "WR" ? "CCG" : "CSMT",
    destinationCode: line === "WR" ? "BVI" : "TNA",
    nextStationCode: "DR",
    etaMinutes: 4,
    platform: 4,
    isDemoData: true,
    coaches: DEFAULT_12_COACH_LAYOUT.map((category, idx) => {
      const score = scores[idx] ?? 50;
      return {
        coachNumber: idx + 1,
        category,
        crowdLevel: scoreToCrowdLevel(score),
        densityScore: score,
        confidence: 0.82,
        visiblePersonEstimate: Math.round(score * 0.4),
        source: "demo_simulation",
        updatedAtIso: nowIso,
      };
    }),
    recommendedCoachNumbers: [8, 11, 12],
    methodologyNote:
      "Local Mock Adapter: Simulated 12-coach occupancy profile for backend contract verification.",
  };
}

export async function handleGetCoachOccupancy(
  ctx: ApiRequestContext,
): Promise<HttpResponse<TrainRadarSnapshot>> {
  return executeApiHandler(ctx, async () => {
    const params = parseWithSchema(
      CoachOccupancyParamsSchema,
      {
        trainId: ctx.pathParams?.trainId,
        line: ctx.query?.line,
      },
      "coach occupancy params",
    );
    const snapshot = buildMockTrainOccupancy(params.trainId, params.line);
    return {
      data: snapshot,
      isDemoData: snapshot.isDemoData,
    };
  });
}
