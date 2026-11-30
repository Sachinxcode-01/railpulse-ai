import { describe, expect, it } from "vitest";
import { PlatformHeatmapResponseSchema } from "../../packages/contracts/src/index";
import {
  InMemoryCrowdReportsRepository,
  buildAggregatedPlatformHeatmap,
  handleCreateReport,
  handleGetPlatformHeatmap,
} from "../../services/api/src/index";

describe("Phase 10 Interactive Platform Heatmaps", () => {
  it("never extrapolates a single observed zone to station-wide accuracy", () => {
    const now = Date.now();
    const res = buildAggregatedPlatformHeatmap({
      stationCode: "DR",
      line: "WR",
      zoneCount: 12,
      includeSimulated: false,
      nowMs: now,
      observations: [
        {
          reportId: "obs-z8",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "low",
          source: "commuter_report",
          observedAtIso: new Date(now - 60_000).toISOString(),
          isSimulated: false,
        },
      ],
    });

    expect(res.isSchematicDiagram).toBe(true);
    expect(res.observedZoneCount).toBe(1);
    expect(res.stationWideReliability).toBe("partial_single_zone");
    expect(res.zones[7]?.crowdLevel).toBe("low");
    expect(res.zones[0]?.crowdLevel).toBe("unknown");
    expect(res.zones[0]?.densityScore).toBeNull();
    expect(PlatformHeatmapResponseSchema.safeParse(res).success).toBe(true);
  });

  it("connects handleGetPlatformHeatmap to CrowdReportsRepository across configurable zone counts", async () => {
    const repo = new InMemoryCrowdReportsRepository();

    await handleCreateReport(
      {
        method: "POST",
        path: "/v1/reports",
        body: {
          line: "WR",
          stationCode: "DR",
          trainCode: "WR-90412",
          coachNumber: 8,
          platformZone: 8,
          crowdLevel: "moderate",
          reportMode: "manual",
        },
      },
      repo,
    );

    const heatmap15 = await handleGetPlatformHeatmap(
      {
        method: "GET",
        path: "/v1/stations/DR/heatmap",
        pathParams: { stationCode: "DR" },
        query: { line: "WR", zoneCount: "15", includeSimulated: "false" },
      },
      repo,
    );

    expect(heatmap15.statusCode).toBe(200);
    expect(heatmap15.body.ok).toBe(true);
    if (heatmap15.body.ok) {
      expect(heatmap15.body.data.zones).toHaveLength(15);
      expect(heatmap15.body.data.observedZoneCount).toBe(1);
      expect(heatmap15.body.data.stationWideReliability).toBe("partial_single_zone");
      expect(heatmap15.body.data.zones[7]?.crowdLevel).toBe("moderate");
      expect(heatmap15.body.data.zones[7]?.reportCount).toBe(1);
    }
  });
});
