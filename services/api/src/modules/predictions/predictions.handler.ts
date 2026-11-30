import { z } from "zod";
import {
  DirectionSchema,
  RailwayLineSchema,
  ServiceTypeSchema,
  type UpcomingTrainEstimate,
} from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";

const PredictionsParamsSchema = z.object({
  stationCode: z.string().min(2).max(10),
  line: RailwayLineSchema.default("WR"),
  direction: DirectionSchema.default("DOWN"),
  serviceType: ServiceTypeSchema.default("Fast"),
});

export function buildMockPredictions(
  params: z.infer<typeof PredictionsParamsSchema>,
): UpcomingTrainEstimate[] {
  return [
    {
      trainId: `pred-${params.line.toLowerCase()}-1`,
      trainCode: `${params.line}-90412 ${params.serviceType.toUpperCase()}`,
      serviceType: params.serviceType,
      direction: params.direction,
      destinationCode: params.direction === "UP" ? "CCG" : "BVI",
      platform: 4,
      etaMinutes: 3,
      overallCrowdLevel: "moderate",
      overallConfidence: 0.84,
      recommendedCoachNumbers: [8, 11, 12],
      isDemoData: true,
    },
    {
      trainId: `pred-${params.line.toLowerCase()}-2`,
      trainCode: `${params.line}-90418 ${params.serviceType.toUpperCase()}`,
      serviceType: params.serviceType,
      direction: params.direction,
      destinationCode: params.direction === "UP" ? "CCG" : "BVI",
      platform: 4,
      etaMinutes: 9,
      overallCrowdLevel: "low",
      overallConfidence: 0.72,
      recommendedCoachNumbers: [8, 9, 11],
      isDemoData: true,
    },
  ];
}

export async function handleGetPredictions(
  ctx: ApiRequestContext,
): Promise<HttpResponse<{ stationCode: string; predictions: UpcomingTrainEstimate[] }>> {
  return executeApiHandler(ctx, async () => {
    const params = parseWithSchema(
      PredictionsParamsSchema,
      {
        stationCode: ctx.pathParams?.stationCode,
        line: ctx.query?.line,
        direction: ctx.query?.direction,
        serviceType: ctx.query?.serviceType,
      },
      "predictions params",
    );
    return {
      data: {
        stationCode: params.stationCode,
        predictions: buildMockPredictions(params),
      },
      isDemoData: true,
    };
  });
}
