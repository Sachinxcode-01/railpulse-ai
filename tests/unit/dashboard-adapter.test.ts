import { describe, expect, it } from "vitest";
import {
  AiScanResultSchema,
  CommuterReportSummarySchema,
  StationDashboardResponseSchema,
} from "../../packages/contracts/src/index";
import {
  getDemoStationDashboard,
  runDemoAiScan,
  submitDemoManualReport,
} from "../../apps/web/src/features/demo/demo-adapter";
import { fetchStationDashboard } from "../../apps/web/src/services/dashboard-api";

describe("Phase 04 Dashboard Adapter & Contracts", () => {
  it("returns honest unconnected state when demo adapter is off and API URL is unset", async () => {
    const res = await fetchStationDashboard(
      { line: "WR", stationCode: "DR", direction: "DOWN", serviceType: "Fast" },
      { useDemoAdapter: false },
    );
    expect(res.dataSourceMode).toBe("unconnected");
    expect(res.activeTrain).toBeNull();
    expect(res.upcomingTrains).toHaveLength(0);
    expect(StationDashboardResponseSchema.safeParse(res).success).toBe(true);
  });

  it("returns explicitly labeled demo_adapter payload when demo adapter is enabled", () => {
    const res = getDemoStationDashboard({
      line: "CR",
      stationCode: "TNA",
      direction: "UP",
      serviceType: "Slow",
    });
    expect(res.dataSourceMode).toBe("demo_adapter");
    expect(res.activeTrain?.isDemoData).toBe(true);
    expect(res.platformZones).toHaveLength(12);
    expect(res.upcomingTrains.length).toBeGreaterThanOrEqual(2);
    expect(res.recentReports.every((r) => r.source === "demo_simulation")).toBe(true);
    expect(StationDashboardResponseSchema.safeParse(res).success).toBe(true);
  });

  it("validates demo manual report and demo AI doorway scan outputs", () => {
    const report = submitDemoManualReport({
      line: "WR",
      stationCode: "DR",
      trainCode: "WR-90412 FAST",
      coachNumber: 8,
      crowdLevel: "low",
      note: "Clear doorway",
    });
    expect(report.source).toBe("demo_simulation");
    expect(CommuterReportSummarySchema.safeParse(report).success).toBe(true);

    const scan = runDemoAiScan(8);
    expect(scan.isDemoData).toBe(true);
    expect(scan.scopeNote).toContain("doorway");
    expect(AiScanResultSchema.safeParse(scan).success).toBe(true);
  });
});
