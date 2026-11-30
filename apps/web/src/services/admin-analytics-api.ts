import {
  CROWD_LEVEL_META,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  scoreToCrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import {
  AdminAnalyticsOverviewSchema,
  ModerationAuditRecordSchema,
  type AdminAnalyticsOverview,
  type AdminAnalyticsRange,
  type AdminDataScope,
  type ModerationActionRequest,
  type ModerationAuditRecord,
} from "@railpulse/contracts";
import { getWebEnv } from "@/config/env";

export class AdminApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AdminApiError";
  }
}

export function buildIsolatedAdminDemoPreview(
  range: AdminAnalyticsRange,
): AdminAnalyticsOverview {
  const nowIso = new Date().toISOString();
  const demoScores: Record<string, number> = {
    CCG: 42,
    CSMT: 68,
    DR: 84,
    BA: 54,
    ADH: 72,
    BVI: 48,
    CLA: 76,
    GC: 64,
    TNA: 58,
    VSH: 36,
  };

  return {
    dataScope: "demonstration_only",
    range,
    isDemoData: true,
    authorityDisclaimer:
      "DEMO ANALYTICS PREVIEW — Isolated simulated dataset. Not affiliated with, endorsed by, or connected to Indian Railways / Mumbai Railway authorities.",
    stationOverview: MUMBAI_STATIONS.map((st, idx) => {
      const score = demoScores[st.code] ?? 50;
      return {
        stationCode: st.code,
        stationName: st.name,
        lines: [...st.lines],
        lat: st.lat,
        lng: st.lng,
        crowdLevel: scoreToCrowdLevel(score),
        averageDensityScore: score,
        observationCount: 4 + (idx % 5),
        averageConfidence: 0.79,
        freshnessStatus: idx % 4 === 0 ? "aging" : "fresh",
      };
    }),
    timePeriodTrends: [
      { period: "morning_peak", label: "Morning Peak", averageDensityScore: 76, observationCount: 18 },
      { period: "midday", label: "Midday", averageDensityScore: 44, observationCount: 11 },
      { period: "evening_peak", label: "Evening Peak", averageDensityScore: 84, observationCount: 22 },
      { period: "late_night", label: "Late Night", averageDensityScore: 26, observationCount: 6 },
    ],
    routeConditions: (["WR", "CR", "HR", "TH"] as RailwayLineId[]).map((line, i) => {
      const score = [64, 72, 52, 38][i] ?? 50;
      return {
        line,
        lineName: RAILWAY_LINES[line].name,
        averageDensityScore: score,
        crowdLevel: scoreToCrowdLevel(score),
        observationCount: 12 + i * 3,
        peakStationCode: ["DR", "CLA", "CSMT", "TNA"][i] ?? "DR",
      };
    }),
    coachUtilization: Array.from({ length: 12 }, (_, idx) => {
      const score = [34, 62, 78, 56, 48, 42, 52, 74, 66, 44, 38, 30][idx] ?? 50;
      return {
        coachNumber: idx + 1,
        averageDensityScore: score,
        crowdLevel: scoreToCrowdLevel(score),
        reportCount: 3 + (idx % 4),
      };
    }),
    reportActivity: {
      totalRealReports: 0,
      totalSimulatedExcluded: 57,
      manualReports: 39,
      aiAssistedReports: 18,
      pendingModerationCount: 2,
    },
    aiScanStats: {
      totalAiScans: 18,
      averageImageQuality: 0.82,
      lowQualityScansCount: 2,
    },
    freshnessSummary: {
      fresh: 7,
      aging: 3,
      stale: 0,
      offline: 0,
    },
    lowConfidenceObservations: [
      {
        reportId: "demo-lowconf-1",
        line: "CR",
        stationCode: "CLA",
        trainCode: "demo-cr-102",
        coachNumber: 3,
        crowdLevel: "high",
        source: "ai_visible_estimate",
        reportedAtIso: nowIso,
        confidence: 0.44,
        imageQualityScore: 0.51,
        moderationStatus: "pending",
        isSimulated: true,
      },
    ],
    moderationQueue: [
      {
        reportId: "demo-lowconf-1",
        line: "CR",
        stationCode: "CLA",
        trainCode: "demo-cr-102",
        coachNumber: 3,
        crowdLevel: "high",
        source: "ai_visible_estimate",
        reportedAtIso: nowIso,
        confidence: 0.44,
        imageQualityScore: 0.51,
        moderationStatus: "pending",
        isSimulated: true,
      },
      {
        reportId: "demo-mod-2",
        line: "WR",
        stationCode: "DR",
        trainCode: "demo-wr-904",
        coachNumber: 8,
        crowdLevel: "moderate",
        source: "commuter_report",
        reportedAtIso: nowIso,
        confidence: 0.78,
        moderationStatus: "pending",
        isSimulated: true,
      },
    ],
    recentAuditLogs: [],
    generatedAtIso: nowIso,
  };
}

export async function fetchAdminAnalytics(params: {
  range: AdminAnalyticsRange;
  dataScope: AdminDataScope;
  token?: string;
  previewSimulated?: boolean;
}): Promise<AdminAnalyticsOverview> {
  if (params.previewSimulated) {
    return buildIsolatedAdminDemoPreview(params.range);
  }

  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    throw new AdminApiError(
      "Admin API endpoint is not configured (NEXT_PUBLIC_API_BASE_URL).",
      "ADMIN_API_UNCONNECTED",
    );
  }
  if (!params.token) {
    throw new AdminApiError(
      "Administrator Cognito session is required.",
      "UNAUTHORIZED",
    );
  }

  const baseUrl = getWebEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
  const query = new URLSearchParams({
    range: params.range,
    dataScope: params.dataScope,
  });

  const res = await fetch(`${baseUrl}/v1/admin/analytics?${query.toString()}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${params.token}`,
    },
  });

  const payload = (await res.json().catch(() => ({}))) as {
    data?: unknown;
    error?: { message?: string; code?: string };
  };

  if (!res.ok) {
    throw new AdminApiError(
      payload.error?.message ?? `Admin analytics request failed (${res.status}).`,
      payload.error?.code ?? `HTTP_${res.status}`,
    );
  }

  const parsed = AdminAnalyticsOverviewSchema.safeParse(payload.data ?? payload);
  if (!parsed.success) {
    throw new AdminApiError("Invalid admin analytics response contract.", "INVALID_CONTRACT");
  }

  return parsed.data;
}

export async function submitModerationAction(
  input: ModerationActionRequest,
  token: string,
): Promise<ModerationAuditRecord> {
  const baseUrl = getWebEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/v1/admin/moderation`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    data?: unknown;
    error?: { message?: string; code?: string };
  };

  if (!res.ok) {
    throw new AdminApiError(
      payload.error?.message ?? `Moderation request failed (${res.status}).`,
      payload.error?.code ?? `HTTP_${res.status}`,
    );
  }

  const parsed = ModerationAuditRecordSchema.safeParse(payload.data ?? payload);
  if (!parsed.success) {
    throw new AdminApiError("Invalid moderation audit response.", "INVALID_CONTRACT");
  }
  return parsed.data;
}

export function getCrowdBarColor(score: number | null): string {
  if (score === null) return CROWD_LEVEL_META.unknown.hex;
  return CROWD_LEVEL_META[scoreToCrowdLevel(score)].hex;
}
