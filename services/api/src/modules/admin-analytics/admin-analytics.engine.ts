import {
  CROWD_LEVEL_META,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  scoreToCrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import type {
  AdminAnalyticsOverview,
  AdminAnalyticsRange,
  AdminCoachUtilizationItem,
  AdminDataScope,
  AdminModeratableReport,
  AdminRouteConditionItem,
  AdminStationOverviewItem,
  AdminTimePeriodTrendItem,
  DataFreshnessStatus,
} from "@railpulse/contracts";
import type { CrowdReportRecord } from "../crowd-reports/crowd-reports.repository";
import type { InMemoryModerationAuditStore } from "./moderation-audit.store";

const RANGE_MS: Record<AdminAnalyticsRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  all: Number.POSITIVE_INFINITY,
};

function deriveFreshness(latestMs: number | null, nowMs: number): DataFreshnessStatus {
  if (latestMs === null) return "offline";
  const ageMin = (nowMs - latestMs) / 60_000;
  if (ageMin <= 10) return "fresh";
  if (ageMin <= 20) return "aging";
  if (ageMin <= 30) return "stale";
  return "offline";
}

function deriveConfidence(record: CrowdReportRecord): number {
  const base = record.source === "ai_visible_estimate" ? 0.85 : 0.78;
  if (record.imageQualityScore !== undefined) {
    return Number((base * Math.max(0.35, record.imageQualityScore)).toFixed(2));
  }
  return base;
}

function classifyPeriod(iso: string): AdminTimePeriodTrendItem["period"] {
  const hour = new Date(iso).getUTCHours();
  // Shift +5:30 IST approx (+5h)
  const istHour = (hour + 5) % 24;
  if (istHour >= 7 && istHour <= 11) return "morning_peak";
  if (istHour >= 12 && istHour <= 16) return "midday";
  if (istHour >= 17 && istHour <= 21) return "evening_peak";
  return "late_night";
}

export function computeAdminAnalyticsOverview(params: {
  allRecords: readonly CrowdReportRecord[];
  range: AdminAnalyticsRange;
  dataScope: AdminDataScope;
  auditStore: InMemoryModerationAuditStore;
  nowMs?: number;
}): AdminAnalyticsOverview {
  const nowMs = params.nowMs ?? Date.now();
  const cutoffMs = params.range === "all" ? 0 : nowMs - RANGE_MS[params.range];

  const inRange = params.allRecords.filter((r) => Date.parse(r.reportedAtIso) >= cutoffMs);
  const realRecords = inRange.filter((r) => !r.isSimulated);
  const simulatedRecords = inRange.filter((r) => r.isSimulated);

  // Strict separation: never mix real observations with demonstration data
  const scopedRecords =
    params.dataScope === "demonstration_only" ? simulatedRecords : realRecords;

  // 1. Station congestion overview
  const stationOverview: AdminStationOverviewItem[] = MUMBAI_STATIONS.map((station) => {
    const matching = scopedRecords.filter((r) => r.stationCode === station.code);
    if (matching.length === 0) {
      return {
        stationCode: station.code,
        stationName: station.name,
        lines: [...station.lines],
        lat: station.lat,
        lng: station.lng,
        crowdLevel: "unknown",
        averageDensityScore: null,
        observationCount: 0,
        averageConfidence: 0,
        freshnessStatus: "offline",
      };
    }

    const avgScore = Math.round(
      matching.reduce((sum, r) => sum + CROWD_LEVEL_META[r.crowdLevel].maxDensityScore, 0) /
        matching.length,
    );
    const avgConf = Number(
      (matching.reduce((sum, r) => sum + deriveConfidence(r), 0) / matching.length).toFixed(2),
    );
    const latestMs = Math.max(...matching.map((r) => Date.parse(r.reportedAtIso)));

    return {
      stationCode: station.code,
      stationName: station.name,
      lines: [...station.lines],
      lat: station.lat,
      lng: station.lng,
      crowdLevel: scoreToCrowdLevel(avgScore),
      averageDensityScore: avgScore,
      observationCount: matching.length,
      averageConfidence: avgConf,
      freshnessStatus: deriveFreshness(latestMs, nowMs),
    };
  });

  // 2. Time-period trends
  const PERIOD_META: Array<{ period: AdminTimePeriodTrendItem["period"]; label: string }> = [
    { period: "morning_peak", label: "Morning Peak" },
    { period: "midday", label: "Midday" },
    { period: "evening_peak", label: "Evening Peak" },
    { period: "late_night", label: "Late Night" },
  ];

  const timePeriodTrends: AdminTimePeriodTrendItem[] = PERIOD_META.map(({ period, label }) => {
    const matching = scopedRecords.filter((r) => classifyPeriod(r.reportedAtIso) === period);
    const avg =
      matching.length === 0
        ? null
        : Math.round(
            matching.reduce((sum, r) => sum + CROWD_LEVEL_META[r.crowdLevel].maxDensityScore, 0) /
              matching.length,
          );
    return {
      period,
      label,
      averageDensityScore: avg,
      observationCount: matching.length,
    };
  });

  // 3. Route-level crowd conditions
  const routeConditions: AdminRouteConditionItem[] = (["WR", "CR", "HR", "TH"] as RailwayLineId[]).map(
    (line) => {
      const matching = scopedRecords.filter((r) => r.line === line);
      if (matching.length === 0) {
        return {
          line,
          lineName: RAILWAY_LINES[line].name,
          averageDensityScore: null,
          crowdLevel: "unknown",
          observationCount: 0,
          peakStationCode: null,
        };
      }
      const avg = Math.round(
        matching.reduce((sum, r) => sum + CROWD_LEVEL_META[r.crowdLevel].maxDensityScore, 0) /
          matching.length,
      );
      const sortedBySeverity = [...matching].sort(
        (a, b) =>
          CROWD_LEVEL_META[b.crowdLevel].maxDensityScore -
          CROWD_LEVEL_META[a.crowdLevel].maxDensityScore,
      );
      return {
        line,
        lineName: RAILWAY_LINES[line].name,
        averageDensityScore: avg,
        crowdLevel: scoreToCrowdLevel(avg),
        observationCount: matching.length,
        peakStationCode: sortedBySeverity[0]?.stationCode ?? null,
      };
    },
  );

  // 4. Coach utilization estimates (Coaches 1–12)
  const coachUtilization: AdminCoachUtilizationItem[] = Array.from({ length: 12 }, (_, idx) => {
    const coachNumber = idx + 1;
    const matching = scopedRecords.filter((r) => r.coachNumber === coachNumber);
    if (matching.length === 0) {
      return {
        coachNumber,
        averageDensityScore: null,
        crowdLevel: "unknown",
        reportCount: 0,
      };
    }
    const avg = Math.round(
      matching.reduce((sum, r) => sum + CROWD_LEVEL_META[r.crowdLevel].maxDensityScore, 0) /
        matching.length,
    );
    return {
      coachNumber,
      averageDensityScore: avg,
      crowdLevel: scoreToCrowdLevel(avg),
      reportCount: matching.length,
    };
  });

  // 5 & 6. Report activity & AI scan stats
  const manualReports = scopedRecords.filter((r) => r.reportMode === "manual").length;
  const aiScans = scopedRecords.filter(
    (r) => r.reportMode === "ai_assisted" || r.source === "ai_visible_estimate",
  );
  const scoredAiScans = aiScans.filter((r) => r.imageQualityScore !== undefined);
  const averageImageQuality =
    scoredAiScans.length === 0
      ? null
      : Number(
          (
            scoredAiScans.reduce((sum, r) => sum + (r.imageQualityScore ?? 0), 0) /
            scoredAiScans.length
          ).toFixed(2),
        );
  const lowQualityScansCount = scoredAiScans.filter((r) => (r.imageQualityScore ?? 1) < 0.6).length;

  // 7. Data freshness monitoring
  const freshnessSummary = {
    fresh: stationOverview.filter((s) => s.freshnessStatus === "fresh").length,
    aging: stationOverview.filter((s) => s.freshnessStatus === "aging").length,
    stale: stationOverview.filter((s) => s.freshnessStatus === "stale").length,
    offline: stationOverview.filter((s) => s.freshnessStatus === "offline").length,
  };

  // 8 & 9. Low-confidence monitoring & moderation queue
  const moderatable: AdminModeratableReport[] = scopedRecords.map((r) => ({
    reportId: r.reportId,
    line: r.line,
    stationCode: r.stationCode,
    trainCode: r.trainCode,
    coachNumber: r.coachNumber,
    crowdLevel: r.crowdLevel,
    source: r.source,
    reportedAtIso: r.reportedAtIso,
    confidence: deriveConfidence(r),
    ...(r.imageQualityScore !== undefined ? { imageQualityScore: r.imageQualityScore } : {}),
    moderationStatus: params.auditStore.getStatus(r.reportId),
    isSimulated: r.isSimulated,
  }));

  const lowConfidenceObservations = moderatable.filter(
    (m) => m.confidence < 0.65 || (m.imageQualityScore !== undefined && m.imageQualityScore < 0.6),
  );
  const pendingModerationCount = moderatable.filter(
    (m) => m.moderationStatus === "pending",
  ).length;

  return {
    dataScope: params.dataScope,
    range: params.range,
    isDemoData: params.dataScope === "demonstration_only",
    authorityDisclaimer:
      "Prototype Operations Analytics — Isolated from official Indian Railways / Mumbai Railway systems and never implies endorsement or operational authority.",
    stationOverview,
    timePeriodTrends,
    routeConditions,
    coachUtilization,
    reportActivity: {
      totalRealReports: realRecords.length,
      totalSimulatedExcluded: simulatedRecords.length,
      manualReports,
      aiAssistedReports: aiScans.length,
      pendingModerationCount,
    },
    aiScanStats: {
      totalAiScans: aiScans.length,
      averageImageQuality,
      lowQualityScansCount,
    },
    freshnessSummary,
    lowConfidenceObservations,
    moderationQueue: moderatable.slice(0, 25),
    recentAuditLogs: params.auditStore.listAuditLogs(25),
    generatedAtIso: new Date(nowMs).toISOString(),
  };
}
