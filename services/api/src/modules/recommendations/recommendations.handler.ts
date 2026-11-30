import { z } from "zod";
import { CoachCategorySchema, RailwayLineSchema, type CoachObservation } from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import { buildMockTrainOccupancy } from "../coach-occupancy/coach-occupancy.handler";

const RecommendationsParamsSchema = z.object({
  trainId: z.string().min(1).max(64),
  line: RailwayLineSchema.default("WR"),
  category: CoachCategorySchema.optional(),
  limit: z.coerce.number().int().min(1).max(6).default(3),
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
  const eligible = coaches.filter((c) => {
    if (options.category && c.category !== options.category) return false;
    return c.densityScore !== null;
  });

  return [...eligible]
    .sort((a, b) => (a.densityScore ?? 100) - (b.densityScore ?? 100))
    .slice(0, options.limit ?? 3)
    .map((c) => ({
      coachNumber: c.coachNumber,
      category: c.category,
      crowdLevel: c.crowdLevel,
      densityScore: c.densityScore,
      confidence: c.confidence,
      rationale: `Comparatively lighter visible doorway density (${c.densityScore ?? "--"}/100).`,
    }));
}

export async function handleGetRecommendations(
  ctx: ApiRequestContext,
): Promise<HttpResponse<{ trainId: string; recommendations: CoachRecommendation[] }>> {
  return executeApiHandler(ctx, async () => {
    const params = parseWithSchema(
      RecommendationsParamsSchema,
      {
        trainId: ctx.pathParams?.trainId,
        line: ctx.query?.line,
        category: ctx.query?.category,
        limit: ctx.query?.limit,
      },
      "recommendations params",
    );
    const train = buildMockTrainOccupancy(params.trainId, params.line);
    const recommendations = computeCoachRecommendations(train.coaches, {
      ...(params.category ? { category: params.category } : {}),
      limit: params.limit,
    });
    return {
      data: { trainId: params.trainId, recommendations },
      isDemoData: true,
    };
  });
}
