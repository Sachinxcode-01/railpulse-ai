import { describe, expect, it } from "vitest";
import {
  InMemoryCrowdReportsRepository,
  aggregateCoachObservations,
  handleCreateReport,
  routeApiRequest,
} from "../../services/api/src/index";

describe("Phase 09 Crowd Aggregation Engine", () => {
  it("applies time-decay weighting, consistency penalties, and image quality scaling", () => {
    const now = Date.now();
    const consistent = aggregateCoachObservations(
      [
        {
          reportId: "r1",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "low",
          source: "ai_visible_estimate",
          imageQualityScore: 0.95,
          observedAtIso: new Date(now - 60_000).toISOString(),
          isSimulated: false,
        },
        {
          reportId: "r2",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "low",
          source: "commuter_report",
          observedAtIso: new Date(now - 2 * 60_000).toISOString(),
          isSimulated: false,
        },
      ],
      { trainCode: "WR-90412", coachNumber: 8, includeSimulated: false, nowMs: now },
    );
    expect(consistent.crowdLevel).toBe("low");
    expect(consistent.observationCount).toBe(2);

    const conflicting = aggregateCoachObservations(
      [
        {
          reportId: "r3",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "low",
          source: "commuter_report",
          observedAtIso: new Date(now - 60_000).toISOString(),
          isSimulated: false,
        },
        {
          reportId: "r4",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "severe",
          source: "commuter_report",
          observedAtIso: new Date(now - 60_000).toISOString(),
          isSimulated: false,
        },
      ],
      { trainCode: "WR-90412", coachNumber: 8, includeSimulated: false, nowMs: now },
    );
    expect(conflicting.confidence).toBeLessThan(consistent.confidence);
  });

  it("expires stale observations and strictly isolates simulated reports", () => {
    const now = Date.now();
    const res = aggregateCoachObservations(
      [
        {
          reportId: "sim-1",
          trainCode: "WR-90412",
          coachNumber: 4,
          crowdLevel: "low",
          source: "demo_simulation",
          observedAtIso: new Date(now - 30_000).toISOString(),
          isSimulated: true,
        },
        {
          reportId: "stale-1",
          trainCode: "WR-90412",
          coachNumber: 4,
          crowdLevel: "severe",
          source: "commuter_report",
          observedAtIso: new Date(now - 45 * 60_000).toISOString(),
          isSimulated: false,
        },
      ],
      { trainCode: "WR-90412", coachNumber: 4, includeSimulated: false, nowMs: now },
    );
    expect(res.crowdLevel).toBe("unknown");
    expect(res.densityScore).toBeNull();
    expect(res.observationCount).toBe(0);
  });
});

describe("Phase 09 Repository, Deduplication & Abuse Prevention", () => {
  it("keeps observations separate from aggregated snapshots, deduplicates, and rejects mutations", async () => {
    const repo = new InMemoryCrowdReportsRepository();

    const first = await handleCreateReport(
      {
        method: "POST",
        path: "/v1/reports",
        headers: { "idempotency-key": "idem-p9-1" },
        body: {
          line: "WR",
          stationCode: "DR",
          trainCode: "WR-90412",
          coachNumber: 8,
          platformZone: 8,
          crowdLevel: "low",
          reportMode: "manual",
          sessionId: "sess-commuter-1",
        },
      },
      repo,
    );
    expect(first.statusCode).toBe(201);
    expect(first.body.ok).toBe(true);
    if (first.body.ok) {
      expect(first.body.data.aggregatedSnapshot.crowdLevel).toBe("low");
      expect(first.body.data.aggregatedSnapshot.observationCount).toBe(1);
    }

    const dup = await handleCreateReport(
      {
        method: "POST",
        path: "/v1/reports",
        headers: { "idempotency-key": "idem-p9-1" },
        body: {
          line: "WR",
          stationCode: "DR",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "low",
        },
      },
      repo,
    );
    expect(dup.statusCode).toBe(200);
    if (dup.body.ok) {
      expect(dup.body.data.deduplicated).toBe(true);
    }

    const del = await routeApiRequest({
      method: "DELETE",
      path: "/v1/reports/rep-1",
    });
    expect(del.statusCode).toBe(403);

    const future = await handleCreateReport(
      {
        method: "POST",
        path: "/v1/reports",
        body: {
          line: "WR",
          stationCode: "DR",
          trainCode: "WR-90412",
          coachNumber: 8,
          crowdLevel: "low",
          observedAtIso: new Date(Date.now() + 10 * 60_000).toISOString(),
        },
      },
      repo,
    );
    expect(future.statusCode).toBe(400);
  });
});
