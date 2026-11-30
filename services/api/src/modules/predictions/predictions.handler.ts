import { z } from "zod";
import {
  DirectionSchema,
  RailwayLineSchema,
  ServiceTypeSchema,
  type StationForecastResponse,
  type UpcomingTrainEstimate,
} from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";
import {
  DynamoDbCrowdReportsRepository,
  defaultCrowdReportsRepository,
  type CrowdReportsRepository,
} from "../crowd-reports/crowd-reports.repository";
import {
  buildSimulatedHistoricalSeries,
  generateStationForecast,
  type HistoricalCrowdPoint,
} from "./forecast-engine";

const PredictionsParamsSchema = z.object({
  stationCode: z.string().min(2).max(10),
  line: RailwayLineSchema.default("WR"),
  direction: DirectionSchema.default("DOWN"),
  serviceType: ServiceTypeSchema.default("Fast"),
  includeSimulated: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

const LEVEL_TO_SCORE = {
  low: 20,
  moderate: 48,
  high: 74,
  severe: 92,
  unknown: 50,
} as const;

export function buildMockPredictions(
  params: {
    stationCode: string;
    line: z.infer<typeof RailwayLineSchema>;
    direction: z.infer<typeof DirectionSchema>;
    serviceType: z.infer<typeof ServiceTypeSchema>;
  },
): UpcomingTrainEstimate[] {
  const forecast = generateStationForecast({
    stationCode: params.stationCode,
    line: params.line,
    direction: params.direction,
    serviceType: params.serviceType,
    history: buildSimulatedHistoricalSeries(params.line),
    useSimulatedDataset: true,
  });

  return forecast.forecasts.map((item) => ({
    trainId: item.trainId,
    trainCode: item.trainCode,
    serviceType: item.serviceType,
    direction: item.direction,
    destinationCode: item.destinationCode,
    platform: item.platform,
    etaMinutes: item.etaMinutes,
    overallCrowdLevel: item.estimatedCrowdLevel,
    overallConfidence: item.confidence,
    recommendedCoachNumbers: [8, 11, 12],
    isDemoData: item.isDemoData,
  }));
}

export async function handleGetPredictions(
  ctx: ApiRequestContext,
  repository ?: CrowdReportsRepository,
): Promise < HttpResponse < StationForecastResponse >> {
    return executeApiHandler(ctx, async () => {
      const params = parseWithSchema(
        PredictionsParamsSchema,
        {
          stationCode: ctx.pathParams?.stationCode,
          line: ctx.query?.line,
          direction: ctx.query?.direction,
          serviceType: ctx.query?.serviceType,
          includeSimulated: ctx.query?.includeSimulated,
        },
        "predictions params",
      );

      let history: HistoricalCrowdPoint[];
      if (params.includeSimulated) {
        history = buildSimulatedHistoricalSeries(params.line);
      } else {
        const reportsTable = process.env.CROWD_REPORTS_TABLE;
        const occupancyTable = process.env.COACH_OCCUPANCY_TABLE;
        const idempotencyTable = process.env.IDEMPOTENCY_TABLE;
        const repo =
          repository ??
          (reportsTable && occupancyTable && idempotencyTable
            ? new DynamoDbCrowdReportsRepository(
              reportsTable,
              occupancyTable,
              idempotencyTable,
            )
            : defaultCrowdReportsRepository);

        const records = await repo.listObservations({
          line: params.line,
          stationCode: params.stationCode,
          includeSimulated: false,
        });

        history = records.map((r) => ({
          densityScore: LEVEL_TO_SCORE[r.crowdLevel],
          observedAtIso: r.reportedAtIso,
          isSimulated: r.isSimulated,
        }));
      }

      const forecast = generateStationForecast({
        stationCode: params.stationCode,
        line: params.line,
        direction: params.direction,
        serviceType: params.serviceType,
        history,
        useSimulatedDataset: params.includeSimulated,
      });

      return {
        data: forecast,
        isDemoData: forecast.isDemoData,
      };
    });
  }
