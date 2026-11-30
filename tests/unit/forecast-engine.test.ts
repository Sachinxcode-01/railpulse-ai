import { describe, expect, it } from "vitest";
import { StationForecastResponseSchema } from "../../packages/contracts/src/index";
import {
  MIN_HISTORICAL_OBSERVATIONS,
  buildSimulatedHistoricalSeries,
  computeExponentialSmoothing,
  computeWeightedMovingAverage,
  evaluateForecastAgainstHeldOut,
  generateStationForecast,
  handleGetPredictions,
} from "../../services/api/src/index";

const FIXED_PEAK_NOW = Date.parse("2026-11-30T09:30:00+05:30");

describe("Phase 12 Crowd Forecasting Engine", () => {
  it("returns 'Insufficient historical data.' when fewer than 5 genuine observations exist", () => {
    const res = generateStationForecast({
      stationCode: "DR",
      line: "WR",
      direction: "DOWN",
      serviceType: "Fast",
      useSimulatedDataset: false,
      nowMs: FIXED_PEAK_NOW,
      history: [
        { densityScore: 50, observedAtIso: new Date(FIXED_PEAK_NOW - 60_000).toISOString(), isSimulated: false },
        { densityScore: 55, observedAtIso: new Date(FIXED_PEAK_NOW - 120_000).toISOString(), isSimulated: false },
        // Simulated points must never satisfy genuine minimum evidence
        ...buildSimulatedHistoricalSeries("WR", FIXED_PEAK_NOW),
      ],
    });

    expect(res.status).toBe("insufficient_historical_data");
    expect(res.message).toBe("Insufficient historical data.");
    expect(res.forecasts).toHaveLength(0);
    expect(res.statisticalMethodNote).toContain("Not a trained machine-learning model");
    expect(StationForecastResponseSchema.safeParse(res).success).toBe(true);
  });

  it("computes WMA, exponential smoothing, and held-out MAE/RMSE on genuine history", () => {
    expect(computeWeightedMovingAverage([20, 40, 60])).toBeCloseTo(46.67, 1);
    expect(computeExponentialSmoothing([20, 40, 60], 0.35)).toBeCloseTo(38.55, 2);

    const genuineHistory = Array.from({ length: MIN_HISTORICAL_OBSERVATIONS + 3 }, (_, idx) => ({
      densityScore: 45 + idx * 3,
      observedAtIso: new Date(FIXED_PEAK_NOW - (10 - idx) * 15 * 60_000).toISOString(),
      isSimulated: false,
    }));

    const evalMetrics = evaluateForecastAgainstHeldOut(genuineHistory);
    expect(evalMetrics.heldOutCount).toBeGreaterThanOrEqual(2);
    expect(evalMetrics.mae).not.toBeNull();
    expect(evalMetrics.rmse).not.toBeNull();

    const forecast = generateStationForecast({
      stationCode: "DR",
      line: "WR",
      direction: "DOWN",
      serviceType: "Fast",
      history: genuineHistory,
      useSimulatedDataset: false,
      nowMs: FIXED_PEAK_NOW,
    });

    expect(forecast.status).toBe("forecast_ready");
    expect(forecast.forecasts).toHaveLength(3);
    expect(forecast.forecasts[0]?.informationKind).toBe("predicted");
    expect(forecast.isDemoData).toBe(false);
    expect(StationForecastResponseSchema.safeParse(forecast).success).toBe(true);
  });

  it("supports labeled demonstration forecasts via handleGetPredictions", async () => {
    const res = await handleGetPredictions({
      method: "GET",
      path: "/v1/stations/DR/predictions",
      pathParams: { stationCode: "DR" },
      query: { line: "WR", includeSimulated: "true" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.ok) {
      expect(res.body.data.status).toBe("forecast_ready");
      expect(res.body.data.isDemoData).toBe(true);
      expect(res.body.data.forecasts[0]?.informationKind).toBe("simulated");
    }
  });
});
