import { describe, expect, it } from "vitest";
import { CoachRecommendationsResponseSchema } from "../../packages/contracts/src/index";
import { generateCoachRecommendations } from "../../services/api/src/index";

const FIXED_NOW = Date.parse("2026-11-30T15:00:00.000Z");

describe("Phase 11 Crowd-Aware Recommendation Engine", () => {
  it("returns insufficient_data for stale, missing, and low-confidence observations", () => {
    const res = generateCoachRecommendations({
      trainId: "tr-1",
      trainCode: "WR-90412",
      direction: "DOWN",
      eligibleCategory: "general",
      isDemoData: false,
      nowMs: FIXED_NOW,
      coaches: [
        {
          coachNumber: 2,
          category: "general",
          crowdLevel: "low",
          densityScore: 20,
          confidence: 0.9,
          visiblePersonEstimate: 5,
          source: "commuter_report",
          informationKind: "observed",
          reportCount: 2,
          updatedAtIso: new Date(FIXED_NOW - 45 * 60_000).toISOString(), // stale (>30m)
        },
        {
          coachNumber: 4,
          category: "general",
          crowdLevel: "unknown",
          densityScore: null,
          confidence: 0,
          visiblePersonEstimate: null,
          source: "commuter_report",
          informationKind: "observed",
          reportCount: 0,
          updatedAtIso: new Date(FIXED_NOW - 2 * 60_000).toISOString(), // missing
        },
        {
          coachNumber: 6,
          category: "general",
          crowdLevel: "low",
          densityScore: 22,
          confidence: 0.3, // low confidence (<0.45)
          visiblePersonEstimate: 5,
          source: "ai_visible_estimate",
          informationKind: "observed",
          reportCount: 1,
          updatedAtIso: new Date(FIXED_NOW - 2 * 60_000).toISOString(),
        },
      ],
    });

    expect(res.status).toBe("insufficient_data");
    expect(res.primaryRecommendation).toBeNull();
    expect(res.alternatives).toHaveLength(0);
    expect(CoachRecommendationsResponseSchema.safeParse(res).success).toBe(true);
  });

  it("never recommends incompatible coach categories and handles train unavailability", () => {
    const unavailable = generateCoachRecommendations({
      trainId: "tr-2",
      trainCode: "WR-90414",
      direction: "UP",
      eligibleCategory: "ladies",
      trainAvailable: false,
      isDemoData: false,
      nowMs: FIXED_NOW,
      coaches: [],
    });
    expect(unavailable.status).toBe("train_unavailable");
    expect(unavailable.primaryRecommendation).toBeNull();

    const ladiesOnly = generateCoachRecommendations({
      trainId: "tr-3",
      trainCode: "WR-90416",
      direction: "DOWN",
      eligibleCategory: "ladies",
      isDemoData: false,
      nowMs: FIXED_NOW,
      coaches: [
        {
          coachNumber: 2,
          category: "general",
          crowdLevel: "low",
          densityScore: 15,
          confidence: 0.92,
          visiblePersonEstimate: 4,
          source: "commuter_report",
          informationKind: "observed",
          reportCount: 3,
          updatedAtIso: new Date(FIXED_NOW - 60_000).toISOString(),
        },
        {
          coachNumber: 3,
          category: "ladies",
          crowdLevel: "moderate",
          densityScore: 45,
          confidence: 0.85,
          visiblePersonEstimate: 10,
          source: "commuter_report",
          informationKind: "observed",
          reportCount: 2,
          updatedAtIso: new Date(FIXED_NOW - 60_000).toISOString(),
        },
      ],
    });

    expect(ladiesOnly.status).toBe("recommended");
    expect(ladiesOnly.primaryRecommendation?.coachNumber).toBe(3);
    expect(ladiesOnly.primaryRecommendation?.category).toBe("ladies");
    expect(ladiesOnly.safetyDisclaimer).toContain("never guarantees safe boarding");
  });

  it("distributes recommendations across similarly suitable coaches and penalizes conflicting data", () => {
    const baseCoaches = [
      {
        coachNumber: 6,
        category: "general" as const,
        crowdLevel: "low" as const,
        densityScore: 24,
        confidence: 0.88,
        visiblePersonEstimate: 6,
        source: "commuter_report" as const,
        informationKind: "observed" as const,
        reportCount: 3,
        updatedAtIso: new Date(FIXED_NOW - 60_000).toISOString(),
      },
      {
        coachNumber: 11,
        category: "general" as const,
        crowdLevel: "low" as const,
        densityScore: 25,
        confidence: 0.88,
        visiblePersonEstimate: 6,
        source: "commuter_report" as const,
        informationKind: "observed" as const,
        reportCount: 3,
        updatedAtIso: new Date(FIXED_NOW - 60_000).toISOString(),
      },
    ];

    const seed0 = generateCoachRecommendations({
      trainId: "tr-4",
      trainCode: "WR-90418",
      direction: "DOWN",
      eligibleCategory: "general",
      distributionSeed: 0,
      consistencyScore: 0.9,
      isDemoData: false,
      nowMs: FIXED_NOW,
      coaches: baseCoaches,
    });
    const seed1 = generateCoachRecommendations({
      trainId: "tr-4",
      trainCode: "WR-90418",
      direction: "DOWN",
      eligibleCategory: "general",
      distributionSeed: 1,
      consistencyScore: 0.5, // conflicting
      isDemoData: false,
      nowMs: FIXED_NOW,
      coaches: baseCoaches,
    });

    expect(seed0.primaryRecommendation?.isTieDistributed).toBe(true);
    expect(seed0.primaryRecommendation?.coachNumber).not.toBe(
      seed1.primaryRecommendation?.coachNumber,
    );
    expect(seed1.overallConfidence).toBeLessThan(seed0.overallConfidence);
    expect(seed1.dataLimitations.some((l) => l.includes("Conflicting"))).toBe(true);
  });
});
