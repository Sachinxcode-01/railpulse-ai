import { describe, expect, it } from "vitest";
import {
  InMemoryCrowdReportsRepository,
  InMemoryModerationAuditStore,
  defaultLocalAuthService,
  handleGetAdminAnalytics,
  handleGetAdminAuditLogs,
  handleModerateReport,
  routeApiRequest,
} from "../../services/api/src/index";

describe("Phase 15 Railway Crowd Analytics & Moderation", () => {
  it("enforces administrator authorization on all administrative endpoints", async () => {
    const commuter = defaultLocalAuthService.seedUser({
      email: "phase15-commuter@example.com",
      password: "RailPulse!2026",
      groups: ["Commuter"],
    });
    const admin = defaultLocalAuthService.seedUser({
      email: "phase15-admin@example.com",
      password: "RailPulse!2026",
      groups: ["Administrator"],
    });

    const commuterToken = defaultLocalAuthService.signJwtForUser(commuter, "id");
    const adminToken = defaultLocalAuthService.signJwtForUser(admin, "id");

    // Guest blocked (401)
    expect((await routeApiRequest({ method: "GET", path: "/v1/admin/analytics" })).statusCode).toBe(
      401,
    );
    expect(
      (
        await routeApiRequest({
          method: "POST",
          path: "/v1/admin/moderation",
          body: { reportId: "rep-1", action: "approve", reason: "Looks valid" },
        })
      ).statusCode,
    ).toBe(401);
    expect((await routeApiRequest({ method: "GET", path: "/v1/admin/audit-logs" })).statusCode).toBe(
      401,
    );

    // Commuter blocked (403), even with spoofed headers
    expect(
      (
        await handleGetAdminAnalytics({
          method: "GET",
          path: "/v1/admin/analytics",
          headers: { authorization: `Bearer ${commuterToken}`, "x-user-role": "administrator" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await handleModerateReport({
          method: "POST",
          path: "/v1/admin/moderation",
          headers: { authorization: `Bearer ${commuterToken}` },
          body: { reportId: "rep-1", action: "approve", reason: "Spoof attempt" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await handleGetAdminAuditLogs({
          method: "GET",
          path: "/v1/admin/audit-logs",
          headers: { authorization: `Bearer ${commuterToken}` },
        })
      ).statusCode,
    ).toBe(403);

    // Administrator allowed (200)
    const adminRes = await handleGetAdminAnalytics({
      method: "GET",
      path: "/v1/admin/analytics",
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(adminRes.statusCode).toBe(200);
  });

  it("separates real observations from demonstration data and records moderation audit logs", async () => {
    const admin = defaultLocalAuthService.seedUser({
      email: "phase15-ops@example.com",
      password: "RailPulse!2026",
      groups: ["Administrator"],
    });
    const adminToken = defaultLocalAuthService.signJwtForUser(admin, "id");

    const repo = new InMemoryCrowdReportsRepository();
    const auditStore = new InMemoryModerationAuditStore();

    // Save 1 real AI-assisted report (low quality -> triggers low-confidence monitoring)
    const realSaved = await repo.saveObservationAndAggregate({
      input: {
        line: "WR",
        stationCode: "DR",
        trainCode: "wr-real-1",
        coachNumber: 4,
        crowdLevel: "high",
        reportMode: "ai_assisted",
        imageQualityScore: 0.48,
        isSimulated: false,
      },
    });

    // Save 1 simulated report (must be excluded from real_only analytics)
    await repo.saveObservationAndAggregate({
      input: {
        line: "CR",
        stationCode: "CSMT",
        trainCode: "cr-sim-1",
        coachNumber: 2,
        crowdLevel: "severe",
        reportMode: "manual",
        isSimulated: true,
      },
    });

    const realAnalytics = await handleGetAdminAnalytics(
      {
        method: "GET",
        path: "/v1/admin/analytics",
        headers: { authorization: `Bearer ${adminToken}` },
        query: { range: "7d", dataScope: "real_only" },
      },
      undefined,
      repo,
      auditStore,
    );

    expect(realAnalytics.statusCode).toBe(200);
    expect(realAnalytics.body.ok).toBe(true);
    if (!realAnalytics.body.ok) return;

    const data = realAnalytics.body.data;
    expect(data.isDemoData).toBe(false);
    expect(data.reportActivity.totalRealReports).toBe(1);
    expect(data.reportActivity.totalSimulatedExcluded).toBe(1);
    expect(data.aiScanStats.totalAiScans).toBe(1);
    expect(data.aiScanStats.lowQualityScansCount).toBe(1);
    expect(data.lowConfidenceObservations.length).toBe(1);

    // Moderate the real report and verify audit log
    const modRes = await handleModerateReport(
      {
        method: "POST",
        path: "/v1/admin/moderation",
        headers: { authorization: `Bearer ${adminToken}` },
        body: {
          reportId: realSaved.report.reportId,
          action: "flag",
          reason: "Low image quality score requires manual verification",
        },
      },
      undefined,
      auditStore,
    );

    expect(modRes.statusCode).toBe(200);
    if (modRes.body.ok) {
      expect(modRes.body.data.newStatus).toBe("flagged");
      expect(modRes.body.data.moderatorEmail).toBe("phase15-ops@example.com");
    }

    const auditLogsRes = await handleGetAdminAuditLogs(
      {
        method: "GET",
        path: "/v1/admin/audit-logs",
        headers: { authorization: `Bearer ${adminToken}` },
      },
      undefined,
      auditStore,
    );
    expect(auditLogsRes.statusCode).toBe(200);
    if (auditLogsRes.body.ok) {
      expect(auditLogsRes.body.data.length).toBe(1);
      expect(auditLogsRes.body.data[0]?.reportId).toBe(realSaved.report.reportId);
    }
  });
});
