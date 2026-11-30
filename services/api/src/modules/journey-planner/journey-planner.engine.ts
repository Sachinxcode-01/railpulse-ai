import {
  CORRIDOR_ROUTES,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  getCoachConfiguration,
  scoreToCrowdLevel,
  type CoachCategory,
  type CrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import type {
  DataFreshnessStatus,
  DeparturePeriod,
  Direction,
  JourneyAlternative,
  JourneyAlternativeTrainOption,
  JourneyComparisonMode,
  JourneyLeg,
  JourneyPlanRequest,
  JourneyPlanResponse,
  ServiceType,
} from "@railpulse/contracts";
import type { IndividualCrowdObservation } from "../crowd-reports/aggregation-engine";
import { aggregateCoachObservations } from "../crowd-reports/aggregation-engine";

interface RawSegment {
  line: RailwayLineId;
  direction: Direction;
  stationCodes: string[];
}

const PERIOD_CONGESTION_FACTOR: Record<DeparturePeriod, number> = {
  now: 1.0,
  morning_peak: 1.24,
  evening_peak: 1.28,
  midday: 0.78,
  late_night: 0.52,
};

const LINE_BASE_DENSITY: Record<RailwayLineId, number> = {
  WR: 54,
  CR: 58,
  HR: 46,
  TH: 38,
};

const STATION_MAP = new Map(MUMBAI_STATIONS.map((s) => [s.code, s]));

function findCandidatePaths(
  originCode: string,
  destinationCode: string,
  maxLegs = 3,
): RawSegment[][] {
  const results: RawSegment[][] = [];

  function dfs(
    currentCode: string,
    visitedStations: Set<string>,
    usedLines: Set<RailwayLineId>,
    currentPath: RawSegment[],
  ) {
    if (currentCode === destinationCode && currentPath.length > 0) {
      results.push([...currentPath]);
      return;
    }
    if (currentPath.length >= maxLegs) {
      return;
    }

    for (const route of CORRIDOR_ROUTES) {
      if (usedLines.has(route.line)) continue;
      const startIdx = route.stationCodes.indexOf(currentCode);
      if (startIdx === -1) continue;

      for (let endIdx = startIdx + 1; endIdx < route.stationCodes.length; endIdx++) {
        const nextCode = route.stationCodes[endIdx]!;
        if (visitedStations.has(nextCode)) continue;

        const nextMeta = STATION_MAP.get(nextCode);
        if (!nextMeta) continue;
        // Only stop mid-route if it's the destination or a verified interchange
        if (nextCode !== destinationCode && !nextMeta.isInterchange) continue;

        const slice = route.stationCodes.slice(startIdx, endIdx + 1);
        const nextVisited = new Set(visitedStations);
        for (const code of slice) {
          nextVisited.add(code);
        }
        const nextUsedLines = new Set(usedLines);
        nextUsedLines.add(route.line);

        currentPath.push({
          line: route.line,
          direction: route.direction,
          stationCodes: slice,
        });
        dfs(nextCode, nextVisited, nextUsedLines, currentPath);
        currentPath.pop();
      }
    }
  }

  dfs(originCode, new Set([originCode]), new Set(), []);

  // Deduplicate identical line+station sequences and sort shortest-first
  const seen = new Set<string>();
  const unique: RawSegment[][] = [];
  for (const path of results) {
    const key = path.map((seg) => `${seg.line}:${seg.stationCodes.join(">")}`).join("|");
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(path);
    }
  }

  unique.sort((a, b) => {
    const transfersDiff = a.length - b.length;
    if (transfersDiff !== 0) return transfersDiff;
    const stopsA = a.reduce((acc, s) => acc + (s.stationCodes.length - 1), 0);
    const stopsB = b.reduce((acc, s) => acc + (s.stationCodes.length - 1), 0);
    return stopsA - stopsB;
  });

  return unique.slice(0, 6);
}

function buildAlternativeTrainOptions(
  line: RailwayLineId,
  stopCount: number,
  baseScore: number | null,
  isSimulated: boolean,
): JourneyAlternativeTrainOption[] {
  const services: ServiceType[] =
    stopCount >= 3 && (line === "WR" || line === "CR")
      ? ["Fast", "Semi-Fast", "Slow"]
      : ["Slow"];

  return services.map((serviceType) => {
    const modifier = serviceType === "Fast" ? 8 : serviceType === "Semi-Fast" ? 3 : -6;
    const score =
      baseScore === null ? null : Math.max(8, Math.min(96, Math.round(baseScore + modifier)));
    const crowdLevel: CrowdLevel = score === null ? "unknown" : scoreToCrowdLevel(score);
    const scheduleNote =
      serviceType === "Fast"
        ? "Skips select intermediate halts; live departure time unverified."
        : serviceType === "Semi-Fast"
          ? "Mixed halt pattern; live departure time unverified."
          : "All-station halt pattern; live departure time unverified.";

    return {
      serviceType,
      label: isSimulated ? `${serviceType} (Simulated)` : `${serviceType} Corridor Service`,
      estimatedCrowdLevel: crowdLevel,
      estimatedDensityScore: score,
      scheduleNote,
    };
  });
}

function pickRecommendedCoaches(
  line: RailwayLineId,
  eligibleCategories: readonly CoachCategory[],
  preference: JourneyPlanRequest["preference"],
): { category: CoachCategory; coachNumbers: number[] } {
  const config = getCoachConfiguration(line, 12);
  const effectiveCategories =
    preference === "accessible" && eligibleCategories.includes("divyangjan")
      ? (["divyangjan"] as const)
      : eligibleCategories;

  const matching = config.coaches.filter((c) => effectiveCategories.includes(c.category));
  const fallback = matching.length > 0 ? matching : config.coaches.filter((c) => c.category === "general");
  const primaryCategory = fallback[0]?.category ?? "general";

  // Prefer non-extreme ends (middle/rear-middle) to avoid FOB doorway bottlenecks
  const preferredCoaches = fallback
    .filter((c) => c.coachNumber >= 4 && c.coachNumber <= 10)
    .slice(0, 3);
  const chosen = (preferredCoaches.length > 0 ? preferredCoaches : fallback.slice(0, 3)).map(
    (c) => c.coachNumber,
  );

  return {
    category: primaryCategory,
    coachNumbers: chosen.length > 0 ? chosen : [5, 7],
  };
}

function summarizeLegObservations(
  observations: readonly IndividualCrowdObservation[],
  line: RailwayLineId,
  departurePeriod: DeparturePeriod,
  isSimulated: boolean,
  nowMs: number,
): {
  densityScore: number | null;
  crowdLevel: CrowdLevel;
  confidence: number;
  freshnessStatus: DataFreshnessStatus;
  informationKind: "observed" | "predicted" | "simulated";
  observationCount: number;
} {
  if (!isSimulated) {
    const valid = observations.filter((o) => !o.isSimulated);
    if (valid.length === 0) {
      return {
        densityScore: null,
        crowdLevel: "unknown",
        confidence: 0,
        freshnessStatus: "offline",
        informationKind: "observed",
        observationCount: 0,
      };
    }

    const aggregated = aggregateCoachObservations(valid, {
      trainCode: `${line}-corridor`,
      coachNumber: 1,
      includeSimulated: false,
      nowMs,
    });
    const ageMin = aggregated.updatedAtIso
      ? (nowMs - Date.parse(aggregated.updatedAtIso)) / 60_000
      : 999;
    const freshnessStatus: DataFreshnessStatus =
      aggregated.densityScore === null
        ? "offline"
        : ageMin <= 10
          ? "fresh"
          : ageMin <= 20
            ? "aging"
            : "stale";
    return {
      densityScore: aggregated.densityScore,
      crowdLevel: aggregated.crowdLevel,
      confidence: aggregated.confidence,
      freshnessStatus,
      informationKind: "observed",
      observationCount: aggregated.observationCount,
    };
  }

  const periodFactor = PERIOD_CONGESTION_FACTOR[departurePeriod];
  const simulatedScore = Math.max(
    12,
    Math.min(92, Math.round(LINE_BASE_DENSITY[line] * periodFactor)),
  );
  return {
    densityScore: simulatedScore,
    crowdLevel: scoreToCrowdLevel(simulatedScore),
    confidence: 0.78,
    freshnessStatus: "fresh",
    informationKind: "simulated",
    observationCount: 4,
  };
}

function buildRecommendationExplanation(params: {
  tags: readonly JourneyComparisonMode[];
  transferCount: number;
  totalStops: number;
  crowdLevel: CrowdLevel;
  densityScore: number | null;
  interchangeNames: readonly string[];
  preference: JourneyPlanRequest["preference"];
  isSimulated: boolean;
}): string {
  const parts: string[] = [];

  if (params.transferCount === 0) {
    parts.push(`Direct single-corridor route (${params.totalStops} stop${params.totalStops === 1 ? "" : "s"}).`);
  } else {
    parts.push(
      `${params.transferCount} interchange${params.transferCount === 1 ? "" : "s"} via ${params.interchangeNames.join(" & ")} (${params.totalStops} total stops).`,
    );
  }

  if (params.densityScore === null || params.crowdLevel === "unknown") {
    parts.push("Live doorway crowd telemetry is currently uncollected for this corridor.");
  } else {
    parts.push(
      `Estimated ${params.crowdLevel} congestion (${params.densityScore}/100${params.isSimulated ? ", simulated" : ""}).`,
    );
  }

  if (params.tags.includes("fastest")) {
    parts.push("Ranked fastest by minimal stops and transfers in the static network.");
  }
  if (params.tags.includes("less_crowded")) {
    parts.push("Comparatively lighter estimated boarding load among supported routes.");
  }
  if (params.tags.includes("balanced")) {
    parts.push("Best overall trade-off between route directness and estimated congestion.");
  }
  if (params.preference === "accessible") {
    parts.push("Prioritizes Divyangjan-eligible coach positioning.");
  }

  return parts.join(" ");
}

export function planCrowdAwareJourneys(
  request: JourneyPlanRequest,
  observationsByLineStation: ReadonlyMap<string, readonly IndividualCrowdObservation[]>,
  nowMs: number = Date.now(),
): JourneyPlanResponse {
  const originCode = request.originStationCode.trim().toUpperCase();
  const destinationCode = request.destinationStationCode.trim().toUpperCase();
  const originMeta = STATION_MAP.get(originCode);
  const destMeta = STATION_MAP.get(destinationCode);
  const updatedAtIso = new Date(nowMs).toISOString();

  const honestyNotice =
    "Routes are computed strictly from the verified RailPulse Mumbai corridor dataset. Departure times, travel durations, and live train availability are never fabricated.";

  if (!originMeta || !destMeta) {
    return {
      originStationCode: originCode,
      destinationStationCode: destinationCode,
      departurePeriod: request.departurePeriod,
      preference: request.preference,
      eligibleCategories: request.eligibleCategories,
      activeComparisonMode: request.comparisonMode,
      isRouteSupported: false,
      unsupportedReason:
        "One or both selected station codes are not present in the supported Mumbai railway dataset.",
      alternatives: [],
      isDemoData: request.isSimulated,
      honestyNotice,
      updatedAtIso,
    };
  }

  if (originCode === destinationCode) {
    return {
      originStationCode: originCode,
      destinationStationCode: destinationCode,
      departurePeriod: request.departurePeriod,
      preference: request.preference,
      eligibleCategories: request.eligibleCategories,
      activeComparisonMode: request.comparisonMode,
      isRouteSupported: false,
      unsupportedReason: "Origin and destination stations must be different.",
      alternatives: [],
      isDemoData: request.isSimulated,
      honestyNotice,
      updatedAtIso,
    };
  }

  const candidatePaths = findCandidatePaths(originCode, destinationCode);
  if (candidatePaths.length === 0) {
    return {
      originStationCode: originCode,
      destinationStationCode: destinationCode,
      departurePeriod: request.departurePeriod,
      preference: request.preference,
      eligibleCategories: request.eligibleCategories,
      activeComparisonMode: request.comparisonMode,
      isRouteSupported: false,
      unsupportedReason: `No supported route found between ${originMeta.name} (${originCode}) and ${destMeta.name} (${destinationCode}) in the current corridor graph.`,
      alternatives: [],
      isDemoData: request.isSimulated,
      honestyNotice,
      updatedAtIso,
    };
  }

  const built: JourneyAlternative[] = candidatePaths.map((segments, pathIndex) => {
    const legs: JourneyLeg[] = segments.map((seg, segIdx) => {
      const fromCode = seg.stationCodes[0]!;
      const toCode = seg.stationCodes[seg.stationCodes.length - 1]!;
      const fromMeta = STATION_MAP.get(fromCode)!;
      const toMeta = STATION_MAP.get(toCode)!;
      const lineMeta = RAILWAY_LINES[seg.line];
      const stopCount = Math.max(1, seg.stationCodes.length - 1);

      const obsKey = `${seg.line}:${fromCode}`;
      const obs = observationsByLineStation.get(obsKey) ?? [];
      const summary = summarizeLegObservations(
        obs,
        seg.line,
        request.departurePeriod,
        request.isSimulated,
        nowMs,
      );

      const coachRec = pickRecommendedCoaches(
        seg.line,
        request.eligibleCategories,
        request.preference,
      );

      return {
        legIndex: segIdx + 1,
        line: seg.line,
        lineName: lineMeta.name,
        direction: seg.direction,
        fromStationCode: fromCode,
        fromStationName: fromMeta.name,
        toStationCode: toCode,
        toStationName: toMeta.name,
        intermediateStationCodes: seg.stationCodes,
        stopCount,
        estimatedCrowdLevel: summary.crowdLevel,
        estimatedDensityScore: summary.densityScore,
        confidence: summary.confidence,
        freshnessStatus: summary.freshnessStatus,
        informationKind: summary.informationKind,
        observationCount: summary.observationCount,
        recommendedCoachCategory: coachRec.category,
        recommendedCoachNumbers: coachRec.coachNumbers,
        alternativeTrainOptions: buildAlternativeTrainOptions(
          seg.line,
          stopCount,
          summary.densityScore,
          request.isSimulated,
        ),
      };
    });

    const totalStops = legs.reduce((sum, l) => sum + l.stopCount, 0);
    const transferCount = Math.max(0, legs.length - 1);
    const interchangeStations = legs.slice(0, -1).map((l) => {
      const meta = STATION_MAP.get(l.toStationCode)!;
      return {
        code: meta.code,
        name: meta.name,
        nameMr: meta.nameMr,
      };
    });

    const scoredLegs = legs.filter((l) => l.estimatedDensityScore !== null);
    const overallDensityScore =
      scoredLegs.length === 0
        ? null
        : Math.round(
            scoredLegs.reduce((sum, l) => sum + (l.estimatedDensityScore ?? 0), 0) /
              scoredLegs.length,
          );
    const overallCrowdLevel =
      overallDensityScore === null ? "unknown" : scoreToCrowdLevel(overallDensityScore);
    const overallConfidence =
      legs.length === 0
        ? 0
        : Number((legs.reduce((sum, l) => sum + l.confidence, 0) / legs.length).toFixed(2));

    const freshnessStatus: DataFreshnessStatus = legs.some((l) => l.freshnessStatus === "offline")
      ? "offline"
      : legs.some((l) => l.freshnessStatus === "stale")
        ? "stale"
        : legs.some((l) => l.freshnessStatus === "aging")
          ? "aging"
          : "fresh";

    const transferPenalty = request.preference === "minimal_transfers" ? 22 : 14;
    const congestionComponent = overallDensityScore ?? 50;
    const balancedScore = Number(
      (totalStops * 8 + transferCount * transferPenalty + congestionComponent * 0.65).toFixed(2),
    );

    return {
      journeyId: `jrn-${originCode.toLowerCase()}-${destinationCode.toLowerCase()}-${pathIndex + 1}`,
      comparisonTags: [],
      totalStops,
      transferCount,
      interchangeStations,
      legs,
      overallCrowdLevel,
      overallDensityScore,
      overallConfidence,
      freshnessStatus,
      informationKind: request.isSimulated ? "simulated" : "observed",
      scheduleVerification: {
        verifiedDepartureTime: null,
        verifiedDurationMinutes: null,
        liveAvailabilityVerified: false,
        scheduleNote:
          "Live departure times and durations are unverified; comparison uses verified corridor topology and crowd observations.",
      },
      recommendationExplanation: "",
      balancedScore,
    };
  });

  // Identify winners for each comparison mode
  const fastestWinner = [...built].sort(
    (a, b) => a.totalStops * 10 + a.transferCount * 15 - (b.totalStops * 10 + b.transferCount * 15),
  )[0];
  const lessCrowdedWinner = [...built].sort((a, b) => {
    const scoreA = a.overallDensityScore ?? 999;
    const scoreB = b.overallDensityScore ?? 999;
    if (scoreA !== scoreB) return scoreA - scoreB;
    return a.transferCount - b.transferCount;
  })[0];
  const balancedWinner = [...built].sort((a, b) => a.balancedScore - b.balancedScore)[0];

  for (const alt of built) {
    const tags: JourneyComparisonMode[] = [];
    if (fastestWinner && alt.journeyId === fastestWinner.journeyId) tags.push("fastest");
    if (lessCrowdedWinner && alt.journeyId === lessCrowdedWinner.journeyId) tags.push("less_crowded");
    if (balancedWinner && alt.journeyId === balancedWinner.journeyId) tags.push("balanced");
    alt.comparisonTags = tags;
    alt.recommendationExplanation = buildRecommendationExplanation({
      tags,
      transferCount: alt.transferCount,
      totalStops: alt.totalStops,
      crowdLevel: alt.overallCrowdLevel,
      densityScore: alt.overallDensityScore,
      interchangeNames: alt.interchangeStations.map((s) => s.name),
      preference: request.preference,
      isSimulated: request.isSimulated,
    });
  }

  // Sort according to active comparison mode
  built.sort((a, b) => {
    if (request.comparisonMode === "fastest") {
      return a.totalStops * 10 + a.transferCount * 15 - (b.totalStops * 10 + b.transferCount * 15);
    }
    if (request.comparisonMode === "less_crowded") {
      const scoreA = a.overallDensityScore ?? 999;
      const scoreB = b.overallDensityScore ?? 999;
      if (scoreA !== scoreB) return scoreA - scoreB;
      return a.transferCount - b.transferCount;
    }
    return a.balancedScore - b.balancedScore;
  });

  return {
    originStationCode: originCode,
    destinationStationCode: destinationCode,
    departurePeriod: request.departurePeriod,
    preference: request.preference,
    eligibleCategories: request.eligibleCategories,
    activeComparisonMode: request.comparisonMode,
    isRouteSupported: true,
    unsupportedReason: null,
    alternatives: built,
    isDemoData: request.isSimulated,
    honestyNotice,
    updatedAtIso,
  };
}
