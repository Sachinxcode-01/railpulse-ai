import { z } from "zod";
import {
  getCoachConfiguration,
  scoreToCrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import {
  RakeLengthSchema,
  RailwayLineSchema,
  type RakeLength,
  type TrainRadarSnapshot,
} from "@railpulse/contracts";
import { AppError } from "../../errors/app-error";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import {
  DynamoDbCoachOccupancyRepository,
  filterExpiredObservations,
  type CoachOccupancyRepository,
} from "./coach-occupancy.repository";

const CoachOccupancyParamsSchema = z.object({
  trainId: z.string().min(1).max(64),
  line: RailwayLineSchema.default("WR"),
  rakeLength: RakeLengthSchema.default(12),
});

export function buildMockTrainOccupancy(
  trainId: string,
  line: RailwayLineId,
  rakeLength: RakeLength = 12,
): TrainRadarSnapshot {
  const config = getCoachConfiguration(line, rakeLength);
  const baseScores = [40, 76, 52, 85, 59, 82, 70, 24, 50, 46, 28, 34, 62, 44, 31];
  const nowIso = new Date().toISOString();

  const coaches = config.coaches.map((slot, idx) => {
    const score = baseScores[idx % baseScores.length] ?? 45;
    return {
      coachNumber: slot.coachNumber,
      category: slot.category,
      crowdLevel: scoreToCrowdLevel(score),
      densityScore: score,
      confidence: 0.82,
      visiblePersonEstimate: Math.round(score * 0.4),
      source: "demo_simulation" as const,
      informationKind: "simulated" as const,
      reportCount: (idx % 4) + 1,
      updatedAtIso: nowIso,
    };
  });

  const recommendedCoachNumbers = [...coaches]
    .sort((a, b) => (a.densityScore ?? 100) - (b.densityScore ?? 100))
    .slice(0, 3)
    .map((c) => c.coachNumber);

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
    coaches,
    recommendedCoachNumbers,
    methodologyNote:
    "Local Mock Adapter: Simulated coach occupancy profile for backend contract verification.",
  };
}

export async function handleGetCoachOccupancy(
  ctx: ApiRequestContext,
  repository?: CoachOccupancyRepository,
): Promise<HttpResponse<TrainRadarSnapshot>> {
  return executeApiHandler(ctx, async () => {
    const params = parseWithSchema(
      CoachOccupancyParamsSchema,
      {
        trainId: ctx.pathParams?.trainId,
        line: ctx.query?.line,
        rakeLength: ctx.query?.rakeLength ? Number(ctx.query.rakeLength) : undefined,
      },
      "coach occupancy params",
    );

    const tableName = process.env.COACH_OCCUPANCY_TABLE;
    const repo =
      repository ?? (tableName ? new DynamoDbCoachOccupancyRepository(tableName) : null);

    if (repo) {
      const liveSnapshot = await repo.getTrainSnapshot(params.trainId);
      if (!liveSnapshot) {
        throw new AppError("NOT_FOUND", `Train snapshot not found: ${params.trainId}`, 404);
      }
      return {
        data: {
          ...liveSnapshot,
          coaches: filterExpiredObservations(liveSnapshot.coaches),
        },
        isDemoData: liveSnapshot.isDemoData,
      };
    }

    const snapshot = buildMockTrainOccupancy(params.trainId, params.line, params.rakeLength);
    return {
      data: snapshot,
      isDemoData: snapshot.isDemoData,
    };
  });
}
