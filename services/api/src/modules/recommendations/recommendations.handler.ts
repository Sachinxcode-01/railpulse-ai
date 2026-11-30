import { z } from "zod";
import {
  CoachCategorySchema,
  DirectionSchema,
  RailwayLineSchema,
  type CoachObservation,
  type CoachRecommendationsResponse,
} from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import { buildMockTrainOccupancy } from "../coach-occupancy/coach-occupancy.handler";
import {
  DynamoDbCoachOccupancyRepository,
  type CoachOccupancyRepository,
} from "../coach-occupancy/coach-occupancy.repository";
import { generateCoachRecommendations } from "./recommendation-engine";

const RecommendationsParamsSchema = z.object({
  trainId: z.string().min(1).max(64),
  line: RailwayLineSchema.default("WR"),
  direction: DirectionSchema.default("DOWN"),
  category: CoachCategorySchema.optional(),
  trainAvailable: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
  distributionSeed: z.coerce.number().int().min(0).optional(),
});

export interface CoachRecommendation {
  coachNumber: number;
  category: CoachObservation["category"];
  crowdLevel: CoachObservation["crowdLevel"];
  densityScore: number | null;
  confidence: number;
  rationale: string;
}

export function computeCoachRecommendations(
  coaches: readonly CoachObservation[],
  options: { category?: CoachObservation["category"]; limit?: number },
): CoachRecommendation[] {
    const result = generateCoachRecommendations({
      trainId: "inline",
      trainCode: "INLINE",
      direction: "DOWN",
      coaches,
      ...(options.category ? { eligibleCategory: options.category } : {}),
      isDemoData: coaches.some((c) => c.informationKind === "simulated"),
    });

    if (!result.primaryRecommendation) return [];
    const all = [result.primaryRecommendation, ...result.alternatives].slice(
      0,
      options.limit ?? 3,
    );
    return all.map((item) => ({
      coachNumber: item.coachNumber,
      category: item.category,
      crowdLevel: item.crowdLevel,
      densityScore: item.densityScore,
      confidence: item.confidence,
      rationale: item.reasoning.join(" · "),
    }));
  }

export async function handleGetRecommendations(
    ctx: ApiRequestContext,
    repository ?: CoachOccupancyRepository,
): Promise < HttpResponse < CoachRecommendationsResponse >> {
      return executeApiHandler(ctx, async () => {
        const params = parseWithSchema(
          RecommendationsParamsSchema,
          {
            trainId: ctx.pathParams?.trainId,
            line: ctx.query?.line,
            direction: ctx.query?.direction,
            category: ctx.query?.category,
            trainAvailable: ctx.query?.trainAvailable,
            distributionSeed: ctx.query?.distributionSeed,
          },
          "recommendations params",
        );

          const tableName = process.env.COACH_OCCUPANCY_TABLE;
          const repo =
            repository ?? (tableName ? new DynamoDbCoachOccupancyRepository(tableName) : null);

          const train = repo
            ? await repo.getTrainSnapshot(params.trainId)
            : buildMockTrainOccupancy(params.trainId, params.line);

          if(!train) {
            return {
              data: generateCoachRecommendations({
                trainId: params.trainId,
                trainCode: params.trainId,
                direction: params.direction,
                coaches: [],
                ...(params.category ? { eligibleCategory: params.category } : {}),
                trainAvailable: false,
                isDemoData: false,
              }),
              isDemoData: false,
            };
          }

    const result = generateCoachRecommendations({
            trainId: train.trainId,
            trainCode: train.trainCode,
            direction: params.direction,
            coaches: train.coaches,
            ...(params.category ? { eligibleCategory: params.category } : {}),
            trainAvailable: params.trainAvailable,
            ...(params.distributionSeed !== undefined
              ? { distributionSeed: params.distributionSeed }
              : {}),
            isDemoData: train.isDemoData,
          });

          return {
            data: result,
            isDemoData: result.isDemoData,
          };
        });
      }
