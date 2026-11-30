import { describe, expect, it } from "vitest";
import {
  planCrowdAwareJourneys,
  routeApiRequest,
  type IndividualCrowdObservation,
} from "../../services/api/src/index";

describe("Phase 13 Crowd-Aware Journey Planner", () => {
  it("calculates direct and interchange routes strictly from the verified railway dataset", () => {
    const direct = planCrowdAwareJourneys(
      {
        originStationCode: "CCG",
        destinationStationCode: "BVI",
        departurePeriod: "morning_peak",
        preference: "balanced",
        eligibleCategories: ["general"],
        comparisonMode: "balanced",
        isSimulated: true,
      },
      new Map(),
    );

    expect(direct.isRouteSupported).toBe(true);
    expect(direct.alternatives.length).toBeGreaterThan(0);
    const firstDirect = direct.alternatives[0]!;
    expect(firstDirect.transferCount).toBe(0);
    expect(firstDirect.legs[0]?.line).toBe("WR");
    expect(firstDirect.legs[0]?.intermediateStationCodes).toEqual(["CCG", "DR", "BA", "ADH", "BVI"]);

    const interchange = planCrowdAwareJourneys(
      {
        originStationCode: "CCG",
        destinationStationCode: "TNA",
        departurePeriod: "evening_peak",
        preference: "balanced",
        eligibleCategories: ["ladies", "first_class"],
        comparisonMode: "fastest",
        isSimulated: true,
      },
      new Map(),
    );

    expect(interchange.isRouteSupported).toBe(true);
    expect(interchange.alternatives.length).toBeGreaterThan(0);
    const firstInterchange = interchange.alternatives[0]!;
    expect(firstInterchange.transferCount).toBe(1);
    expect(firstInterchange.interchangeStations.map((s) => s.code)).toContain("DR");
    expect(firstInterchange.legs[0]?.recommendedCoachNumbers.length).toBeGreaterThan(0);
  });

  it("never fabricates departure times, travel durations, or live train availability", () => {
    const result = planCrowdAwareJourneys(
      {
        originStationCode: "CSMT",
        destinationStationCode: "VSH",
        departurePeriod: "now",
        preference: "less_crowded",
        eligibleCategories: ["general"],
        comparisonMode: "less_crowded",
        isSimulated: true,
      },
      new Map(),
    );

    expect(result.isRouteSupported).toBe(true);
    for (const alt of result.alternatives) {
      expect(alt.scheduleVerification.verifiedDepartureTime).toBeNull();
      expect(alt.scheduleVerification.verifiedDurationMinutes).toBeNull();
      expect(alt.scheduleVerification.liveAvailabilityVerified).toBe(false);
    }
  });

  it("rejects unsupported stations and identical origin/destination", () => {
    const unknownStation = planCrowdAwareJourneys(
      {
        originStationCode: "XYZ",
        destinationStationCode: "DR",
        departurePeriod: "now",
        preference: "balanced",
        eligibleCategories: ["general"],
        comparisonMode: "balanced",
        isSimulated: false,
      },
      new Map(),
    );
    expect(unknownStation.isRouteSupported).toBe(false);
    expect(unknownStation.alternatives).toEqual([]);

    const sameStation = planCrowdAwareJourneys(
      {
        originStationCode: "DR",
        destinationStationCode: "DR",
        departurePeriod: "now",
        preference: "balanced",
        eligibleCategories: ["general"],
        comparisonMode: "balanced",
        isSimulated: false,
      },
      new Map(),
    );
    expect(sameStation.isRouteSupported).toBe(false);
    expect(sameStation.alternatives).toEqual([]);
  });

  it("uses real non-simulated observations when available and stays honest when uncollected", () => {
    const nowMs = Date.now();
    const obsMap = new Map<string, IndividualCrowdObservation[]>([
      [
        "WR:CCG",
        [
          {
            reportId: "obs-1",
            trainCode: "WR-corridor",
            coachNumber: 1,
            source: "commuter_report",
            crowdLevel: "low",
            observedAtIso: new Date(nowMs - 2 * 60_000).toISOString(),
            isSimulated: false,
          },
        ],
      ],
    ]);

    const withObs = planCrowdAwareJourneys(
      {
        originStationCode: "CCG",
        destinationStationCode: "ADH",
        departurePeriod: "now",
        preference: "less_crowded",
        eligibleCategories: ["divyangjan"],
        comparisonMode: "less_crowded",
        isSimulated: false,
      },
      obsMap,
      nowMs,
    );

    expect(withObs.alternatives[0]?.overallCrowdLevel).toBe("low");
    expect(withObs.alternatives[0]?.overallDensityScore).toBe(20);

    const withoutObs = planCrowdAwareJourneys(
      {
        originStationCode: "CCG",
        destinationStationCode: "ADH",
        departurePeriod: "now",
        preference: "balanced",
        eligibleCategories: ["general"],
        comparisonMode: "balanced",
        isSimulated: false,
      },
      new Map(),
      nowMs,
    );

    expect(withoutObs.alternatives[0]?.overallCrowdLevel).toBe("unknown");
    expect(withoutObs.alternatives[0]?.overallDensityScore).toBeNull();
    expect(withoutObs.alternatives[0]?.freshnessStatus).toBe("offline");
  });

  it("routes POST /v1/journeys/plan through lambda-router with Zod validation", async () => {
    const res = await routeApiRequest({
      method: "POST",
      path: "/v1/journeys/plan",
      requestId: "req-phase13-test",
      body: {
        originStationCode: "CCG",
        destinationStationCode: "TNA",
        departurePeriod: "morning_peak",
        preference: "balanced",
        eligibleCategories: ["general"],
        comparisonMode: "balanced",
        isSimulated: true,
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.ok) {
      const data = res.body.data as { isRouteSupported: boolean; alternatives: unknown[] };
      expect(data.isRouteSupported).toBe(true);
      expect(data.alternatives.length).toBeGreaterThan(0);
    }
  });
});
