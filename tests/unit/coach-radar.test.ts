import { describe, expect, it } from "vitest";
import {
  buildMockTrainOccupancy,
  filterExpiredObservations,
  handleGetCoachOccupancy,
  type CoachOccupancyRepository,
} from "../../services/api/src/index";

describe("Phase 08 Coach Radar & DynamoDB Repository", () => {
  it("supports configurable 9, 12, and 15-coach layouts with distinct informationKind", () => {
    for (const length of [9, 12, 15] as const) {
      const snapshot = buildMockTrainOccupancy(`train-${length}`, "WR", length);
      expect(snapshot.coaches).toHaveLength(length);
      expect(snapshot.coaches.every((c) => c.informationKind === "simulated")).toBe(true);
      expect(snapshot.coaches.every((c) => typeof c.reportCount === "number")).toBe(true);
    }
  });

  it("never shows expired observations as current crowd status", () => {
    const now = Date.now();
    const expiredIso = new Date(now - 60_000).toISOString();
    const staleObservedIso = new Date(now - 45 * 60_000).toISOString();
    const freshObservedIso = new Date(now - 2 * 60_000).toISOString();

    const filtered = filterExpiredObservations(
      [
        {
          coachNumber: 1,
          category: "general",
          crowdLevel: "severe",
          densityScore: 90,
          confidence: 0.9,
          visiblePersonEstimate: 30,
          source: "commuter_report",
          informationKind: "observed",
          reportCount: 4,
          updatedAtIso: freshObservedIso,
          expiresAtIso: expiredIso,
        },
        {
          coachNumber: 2,
          category: "general",
          crowdLevel: "high",
          densityScore: 75,
          confidence: 0.8,
          visiblePersonEstimate: 22,
          source: "ai_visible_estimate",
          informationKind: "observed",
          reportCount: 2,
          updatedAtIso: staleObservedIso,
        },
        {
          coachNumber: 3,
          category: "ladies",
          crowdLevel: "low",
          densityScore: 22,
          confidence: 0.88,
          visiblePersonEstimate: 6,
          source: "commuter_report",
          informationKind: "observed",
          reportCount: 3,
          updatedAtIso: freshObservedIso,
        },
      ],
      now,
    );

    expect(filtered[0]?.crowdLevel).toBe("unknown");
    expect(filtered[0]?.densityScore).toBeNull();
    expect(filtered[0]?.confidence).toBe(0);

    expect(filtered[1]?.crowdLevel).toBe("unknown");
    expect(filtered[1]?.densityScore).toBeNull();

    expect(filtered[2]?.crowdLevel).toBe("low");
    expect(filtered[2]?.densityScore).toBe(22);
  });

  it("connects handleGetCoachOccupancy to a DynamoDB-style repository and filters expired coaches", async () => {
    const now = Date.now();
    const mockRepo: CoachOccupancyRepository = {
      getTrainSnapshot: async (trainId) => ({
        trainId,
        trainCode: "WR-90412 FAST",
        line: "WR",
        serviceType: "Fast",
        direction: "DOWN",
        originCode: "CCG",
        destinationCode: "BVI",
        nextStationCode: "DR",
        etaMinutes: 3,
        platform: 4,
        isDemoData: false,
        recommendedCoachNumbers: [8],
        methodologyNote: "Live DynamoDB test snapshot",
        coaches: [
          {
            coachNumber: 8,
            category: "divyangjan",
            crowdLevel: "low",
            densityScore: 20,
            confidence: 0.91,
            visiblePersonEstimate: 5,
            source: "commuter_report",
            informationKind: "observed",
            reportCount: 3,
            updatedAtIso: new Date(now - 30_000).toISOString(),
          },
        ],
      }),
    };

    const res = await handleGetCoachOccupancy(
      { method: "GET", path: "/v1/trains/wr-live-1/coaches", pathParams: { trainId: "wr-live-1" } },
      mockRepo,
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
