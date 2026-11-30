import { scoreToCrowdLevel, type RailwayLineId } from "@railpulse/constants";
import type {
  AiScanResult,
  CommuterReportSummary,
  Direction,
  ManualCrowdReportInput,
  PlatformCongestionZone,
  ServiceType,
  StationDashboardResponse,
  TrainRadarSnapshot,
  UpcomingTrainEstimate,
} from "@railpulse/contracts";
import { DEMO_TRAIN_SNAPSHOTS } from "./demo-data";

export interface DashboardQueryParams {
  line: RailwayLineId;
  stationCode: string;
  direction: Direction;
  serviceType: ServiceType;
}

const FOB_ZONES = new Set([3, 8]);

const DEMO_SAFETY_GUIDANCE: readonly string[] = [
  "Wait behind the yellow platform safety line until the train comes to a complete halt.",
  "Use adjacent coaches (e.g., C8 or C11) when foot-over-bridge zones are congested.",
  "Allow alighting passengers to exit before boarding; never board or alight a moving train.",
  "Visible doorway estimates never represent complete interior coach occupancy.",
];

export function getDemoStationDashboard(
  params: DashboardQueryParams,
): StationDashboardResponse {
  const baseSnapshot =
    DEMO_TRAIN_SNAPSHOTS.find((t) => t.line === params.line) ?? DEMO_TRAIN_SNAPSHOTS[0]!;

  const activeTrain: TrainRadarSnapshot = {
    ...baseSnapshot,
    direction: params.direction,
    serviceType: params.serviceType,
    nextStationCode: params.stationCode,
    isDemoData: true,
    methodologyNote:
      "DEMO ADAPTER ACTIVE: Simulated 12-coach dataset for UI evaluation. Never mixed with genuine commuter reports.",
  };

  const platformZones: PlatformCongestionZone[] = activeTrain.coaches.map((coach) => ({
    zoneNumber: coach.coachNumber,
    crowdLevel: coach.crowdLevel,
    densityScore: coach.densityScore,
    confidence: coach.confidence,
    informationKind: "simulated",
    reportCount: coach.reportCount ?? 0,
    hasFobAccess: FOB_ZONES.has(coach.coachNumber),
  }));

  const upcomingTrains: UpcomingTrainEstimate[] = [
    {
      trainId: `${activeTrain.trainId}-1`,
      trainCode: activeTrain.trainCode,
      serviceType: params.serviceType,
      direction: params.direction,
      destinationCode: activeTrain.destinationCode,
      platform: activeTrain.platform,
      etaMinutes: activeTrain.etaMinutes,
      overallCrowdLevel: "moderate",
      overallConfidence: 0.84,
      recommendedCoachNumbers: activeTrain.recommendedCoachNumbers,
      isDemoData: true,
    },
    {
      trainId: `${activeTrain.trainId}-2`,
      trainCode: `${params.line}-90418 ${params.serviceType.toUpperCase()}`,
      serviceType: params.serviceType,
      direction: params.direction,
      destinationCode: params.direction === "UP" ? "CCG" : activeTrain.destinationCode,
      platform: activeTrain.platform,
      etaMinutes: activeTrain.etaMinutes + 6,
      overallCrowdLevel: "low",
      overallConfidence: 0.72,
      recommendedCoachNumbers: [8, 9, 11],
      isDemoData: true,
    },
    {
      trainId: `${activeTrain.trainId}-3`,
      trainCode: `${params.line}-90424 SLOW`,
      serviceType: "Slow",
      direction: params.direction,
      destinationCode: activeTrain.destinationCode,
      platform: activeTrain.platform + 1,
      etaMinutes: activeTrain.etaMinutes + 11,
      overallCrowdLevel: "high",
      overallConfidence: 0.65,
      recommendedCoachNumbers: [1, 11, 12],
      isDemoData: true,
    },
  ];

  const now = Date.now();
  const recentReports: CommuterReportSummary[] = [
    {
      reportId: "demo-rep-1",
      line: params.line,
      stationCode: params.stationCode,
      trainCode: activeTrain.trainCode,
      coachNumber: 8,
      crowdLevel: "low",
      source: "demo_simulation",
      confidence: 0.88,
      note: "Demo simulation: Coach 8 doorway clear with standing and seating space.",
      reportedAtIso: new Date(now - 90_000).toISOString(),
    },
    {
      reportId: "demo-rep-2",
      line: params.line,
      stationCode: params.stationCode,
      trainCode: activeTrain.trainCode,
      coachNumber: 4,
      crowdLevel: "severe",
      source: "demo_simulation",
      confidence: 0.84,
      note: "Demo simulation: Heavy queue near central staircase.",
      reportedAtIso: new Date(now - 4 * 60_000).toISOString(),
    },
    {
      reportId: "demo-rep-3",
      line: params.line,
      stationCode: params.stationCode,
      trainCode: activeTrain.trainCode,
      coachNumber: 11,
      crowdLevel: "low",
      source: "demo_simulation",
      confidence: 0.79,
      reportedAtIso: new Date(now - 8 * 60_000).toISOString(),
    },
  ];

  return {
    line: params.line,
    stationCode: params.stationCode,
    direction: params.direction,
    serviceType: params.serviceType,
    dataSourceMode: "demo_adapter",
    activeTrain,
    upcomingTrains,
    platformZones,
    recentReports,
    safetyGuidance: [...DEMO_SAFETY_GUIDANCE],
    updatedAtIso: new Date(now - 45_000).toISOString(),
  };
}

export function submitDemoManualReport(
  input: ManualCrowdReportInput,
): CommuterReportSummary {
  return {
    reportId: `demo-rep-${Date.now()}`,
    line: input.line,
    stationCode: input.stationCode,
    trainCode: input.trainCode,
    coachNumber: input.coachNumber,
    crowdLevel: input.crowdLevel,
    source: "demo_simulation",
    confidence: 0.75,
    ...(input.note ? { note: input.note } : {}),
    reportedAtIso: new Date().toISOString(),
  };
}

export function runDemoAiScan(coachNumber: number): AiScanResult {
  const presets: Record<number, { persons: number; score: number }> = {
    2: { persons: 24, score: 86 },
    4: { persons: 21, score: 78 },
    8: { persons: 6, score: 24 },
    11: { persons: 7, score: 28 },
  };
  const matched = presets[coachNumber] ?? { persons: 12, score: 48 };
  return {
    coachNumber,
    visiblePersonEstimate: matched.persons,
    densityScore: matched.score,
    crowdLevel: scoreToCrowdLevel(matched.score),
    confidence: 0.86,
    isDemoData: true,
    scopeNote:
      "Demo Adapter: Simulated doorway/platform visible passenger count only (no facial recognition, no full interior occupancy claim).",
    scannedAtIso: new Date().toISOString(),
  };
}
