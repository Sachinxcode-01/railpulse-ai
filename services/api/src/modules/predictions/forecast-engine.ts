import { scoreToCrowdLevel, type RailwayLineId } from "@railpulse/constants";
import type {
  Direction,
  ForecastEvaluationMetrics,
  ServiceType,
  StationForecastResponse,
  TrainForecastItem,
} from "@railpulse/contracts";

export interface HistoricalCrowdPoint {
  densityScore: number;
  observedAtIso: string;
  isSimulated: boolean;
}

export const MIN_HISTORICAL_OBSERVATIONS = 5;
export const EXPONENTIAL_SMOOTHING_ALPHA = 0.35;

const ROUTE_BASELINE_SCORES: Record<RailwayLineId, number> = {
  WR: 58,
  CR: 62,
  HR: 44,
  TH: 36,
};

const STATISTICAL_METHOD_NOTE =
  "Lightweight statistical heuristic using time-of-day/day-of-week multipliers, weighted moving average, and exponential smoothing (alpha=0.35). Not a trained machine-learning model.";

export function getTimeOfDayFactor(hourLocal: number): number {
  if (hourLocal >= 8 && hourLocal <= 11) return 1.18; // Morning peak
  if (hourLocal >= 17 && hourLocal <= 21) return 1.22; // Evening peak
  if (hourLocal >= 12 && hourLocal <= 16) return 0.85; // Midday
  return 0.72; // Late night / early morning
}

export function getDayOfWeekFactor(dayOfWeek: number): number {
  // 0 = Sunday, 6 = Saturday
  if (dayOfWeek === 0) return 0.72;
  if (dayOfWeek === 6) return 0.86;
  return 1.04;
}

export function computeWeightedMovingAverage(scores: readonly number[]): number {
  if (scores.length === 0) return 0;
  let weightedSum = 0;
  let weightTotal = 0;
  for (let i = 0; i < scores.length; i += 1) {
    const weight = i + 1; // linearly increasing recency weights
    weightedSum += (scores[i] ?? 0) * weight;
    weightTotal += weight;
  }
  return weightTotal > 0 ? weightedSum / weightTotal : 0;
}

export function computeExponentialSmoothing(
  scores: readonly number[],
  alpha = EXPONENTIAL_SMOOTHING_ALPHA,
): number {
  if (scores.length === 0) return 0;
  let level = scores[0] ?? 0;
  for (let i = 1; i < scores.length; i += 1) {
    level = alpha * (scores[i] ?? level) + (1 - alpha) * level;
  }
  return level;
}

export function evaluateForecastAgainstHeldOut(
  history: readonly HistoricalCrowdPoint[],
): ForecastEvaluationMetrics {
  const genuine = history
    .filter((h) => !h.isSimulated)
    .sort((a, b) => Date.parse(a.observedAtIso) - Date.parse(b.observedAtIso));

  if (genuine.length < MIN_HISTORICAL_OBSERVATIONS + 2) {
    return {
      heldOutCount: 0,
      mae: null,
      rmse: null,
      evaluationNote:
        "Insufficient held-out genuine observations for forecast error evaluation.",
    };
  }

  const splitIdx = Math.max(MIN_HISTORICAL_OBSERVATIONS, Math.floor(genuine.length * 0.7));
  const trainScores = genuine.slice(0, splitIdx).map((g) => g.densityScore);
  const heldOut = genuine.slice(splitIdx);

  let absErrorSum = 0;
  let sqErrorSum = 0;
  const rolling = [...trainScores];

  for (const actual of heldOut) {
    const wma = computeWeightedMovingAverage(rolling);
    const smoothed = computeExponentialSmoothing(rolling);
    const pred = Math.min(100, Math.max(0, Math.round(wma * 0.45 + smoothed * 0.55)));
    const err = Math.abs(actual.densityScore - pred);
    absErrorSum += err;
    sqErrorSum += err * err;
    rolling.push(actual.densityScore);
  }

  const count = heldOut.length;
  return {
    heldOutCount: count,
    mae: Number((absErrorSum / count).toFixed(2)),
    rmse: Number(Math.sqrt(sqErrorSum / count).toFixed(2)),
    evaluationNote: `Walk-forward evaluation across ${count} held-out genuine observation(s).`,
  };
}

export function buildSimulatedHistoricalSeries(
  line: RailwayLineId,
  nowMs = Date.now(),
): HistoricalCrowdPoint[] {
  const baseline = ROUTE_BASELINE_SCORES[line];
  const offsets = [-8, -4, 0, 5, 3, 7, 4];
  return offsets.map((delta, idx) => ({
    densityScore: Math.min(100, Math.max(0, baseline + delta)),
    observedAtIso: new Date(nowMs - (offsets.length - idx) * 15 * 60_000).toISOString(),
    isSimulated: true,
  }));
}

export function generateStationForecast(params: {
  stationCode: string;
  line: RailwayLineId;
  direction: Direction;
  serviceType: ServiceType;
  history: readonly HistoricalCrowdPoint[];
  useSimulatedDataset: boolean;
  nowMs?: number;
}): StationForecastResponse {
  const nowMs = params.nowMs ?? Date.now();
  const targetDate = new Date(nowMs);
  const todFactor = getTimeOfDayFactor(targetDate.getHours());
  const dowFactor = getDayOfWeekFactor(targetDate.getDay());
  const routeBaseline = ROUTE_BASELINE_SCORES[params.line];

  // Strictly isolate simulated vs genuine historical points
  const relevantHistory = params.history
    .filter((h) => (params.useSimulatedDataset ? h.isSimulated : !h.isSimulated))
    .sort((a, b) => Date.parse(a.observedAtIso) - Date.parse(b.observedAtIso));

  const evaluation = evaluateForecastAgainstHeldOut(params.history);

  if (relevantHistory.length < MIN_HISTORICAL_OBSERVATIONS) {
    return {
      stationCode: params.stationCode,
      line: params.line,
      direction: params.direction,
      serviceType: params.serviceType,
      status: "insufficient_historical_data",
      message: "Insufficient historical data.",
      forecasts: [],
      evaluation,
      statisticalMethodNote: STATISTICAL_METHOD_NOTE,
      isDemoData: params.useSimulatedDataset,
      generatedAtIso: new Date(nowMs).toISOString(),
    };
  }

  const scores = relevantHistory.map((h) => h.densityScore);
  const wma = computeWeightedMovingAverage(scores);
  const smoothed = computeExponentialSmoothing(scores);
  const recentTrendDelta = Number((smoothed - wma).toFixed(1));

  const baseEstimate = smoothed * 0.6 + wma * 0.25 + routeBaseline * 0.15;
  const horizonSteps = [
    { eta: 4, serviceType: params.serviceType, factor: 1.0, platform: 4 },
    { eta: 10, serviceType: params.serviceType, factor: 0.96, platform: 4 },
    { eta: 17, serviceType: "Slow" as ServiceType, factor: 1.04, platform: 2 },
  ];

  const evidenceConfidence = Math.min(
    0.86,
    Number((0.52 + Math.min(10, relevantHistory.length) * 0.03).toFixed(3)),
  );

  const forecasts: TrainForecastItem[] = horizonSteps.map((step, idx) => {
    const adjusted = Math.min(
      100,
      Math.max(0, Math.round(baseEstimate * todFactor * dowFactor * step.factor)),
    );
    const horizonConfidence = Number(
      Math.max(0.35, evidenceConfidence - idx * 0.07).toFixed(3),
    );

    return {
      trainId: `fc-${params.line.toLowerCase()}-${idx + 1}`,
      trainCode: `${params.line}-${90412 + idx * 6} ${step.serviceType.toUpperCase()}`,
      serviceType: step.serviceType,
      direction: params.direction,
      destinationCode:
        params.direction === "UP" ? (params.line === "WR" ? "CCG" : "CSMT") : "BVI",
      platform: step.platform,
      etaMinutes: step.eta,
      informationKind: params.useSimulatedDataset ? "simulated" : "predicted",
      status: "forecast_ready",
      estimatedCrowdLevel: scoreToCrowdLevel(adjusted),
      estimatedDensityScore: adjusted,
      confidence: horizonConfidence,
      evidenceCount: relevantHistory.length,
      minimumEvidenceRequired: MIN_HISTORICAL_OBSERVATIONS,
      factors: {
        timeOfDayFactor: todFactor,
        dayOfWeekFactor: dowFactor,
        recentTrendDelta,
        routeBaselineScore: routeBaseline,
      },
      isDemoData: params.useSimulatedDataset,
    };
  });

  return {
    stationCode: params.stationCode,
    line: params.line,
    direction: params.direction,
    serviceType: params.serviceType,
    status: "forecast_ready",
    message: params.useSimulatedDataset
      ? "Demonstration forecast generated from labeled simulated historical dataset."
      : `Statistical forecast generated from ${relevantHistory.length} historical observations.`,
    forecasts,
    evaluation,
    statisticalMethodNote: STATISTICAL_METHOD_NOTE,
    isDemoData: params.useSimulatedDataset,
    generatedAtIso: new Date(nowMs).toISOString(),
  };
}
