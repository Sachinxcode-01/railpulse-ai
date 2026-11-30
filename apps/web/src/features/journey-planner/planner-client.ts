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
import {
  JourneyPlanResponseSchema,
  type DeparturePeriod,
  type Direction,
  type JourneyAlternative,
  type JourneyAlternativeTrainOption,
  type JourneyComparisonMode,
  type JourneyLeg,
  type JourneyPlanRequest,
  type JourneyPlanResponse,
  type ServiceType,
} from "@railpulse/contracts";
import { getWebEnv } from "@/config/env";

interface RawSegment {
  line: RailwayLineId;
  direction: Direction;
  stationCodes: string[];
}

const PERIOD_FACTOR: Record<DeparturePeriod, number> = {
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

function findCandidatePaths(originCode: string, destinationCode: string, maxLegs = 3): RawSegment[][] {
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
    if (currentPath.length >= maxLegs) return;

    for (const route of CORRIDOR_ROUTES) {
      if (usedLines.has(route.line)) continue;
      const startIdx = route.stationCodes.indexOf(currentCode);
      if (startIdx === -1) continue;

      for (let endIdx = startIdx + 1; endIdx < route.stationCodes.length; endIdx++) {
        const nextCode = route.stationCodes[endIdx]!;
        if (visitedStations.has(nextCode)) continue;

        const nextMeta = STATION_MAP.get(nextCode);
        if (!nextMeta) continue;
        if (nextCode !== destinationCode && !nextMeta.isInterchange) continue;

        const slice = route.stationCodes.slice(startIdx, endIdx + 1);
        const nextVisited = new Set(visitedStations);
        for (const code of slice) nextVisited.add(code);
        const nextUsedLines = new Set(usedLines);
        nextUsedLines.add(route.line);

        currentPath.push({ line: route.line, direction: route.direction, stationCodes: slice });
        dfs(nextCode, nextVisited, nextUsedLines, currentPath);
        currentPath.pop();
      }
    }
  }

  dfs(originCode, new Set([originCode]), new Set(), []);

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
    const tDiff = a.length - b.length;
    if (tDiff !== 0) return tDiff;
    const sA = a.reduce((acc, s) => acc + (s.stationCodes.length - 1), 0);
    const sB = b.reduce((acc, s) => acc + (s.stationCodes.length - 1), 0);
    return sA - sB;
  });

  return unique.slice(0, 6);
}

function buildAlternativeOptions(
  line: RailwayLineId,
  stopCount: number,
  baseScore: number | null,
  isSimulated: boolean,
): JourneyAlternativeTrainOption[] {
  const services: ServiceType[] =
    stopCount >= 3 && (line === "WR" || line === "CR") ? ["Fast", "Semi-Fast", "Slow"] : ["Slow"];

  return services.map((serviceType) => {
    const mod = serviceType === "Fast" ? 8 : serviceType === "Semi-Fast" ? 3 : -6;
    const score = baseScore === null ? null : Math.max(8, Math.min(96, Math.round(baseScore + mod)));
    const crowdLevel: CrowdLevel = score === null ? "unknown" : scoreToCrowdLevel(score);
    return {
      serviceType,
      label: isSimulated ? `${serviceType} (Simulated)` : `${serviceType} Corridor Service`,
      estimatedCrowdLevel: crowdLevel,
      estimatedDensityScore: score,
      scheduleNote:
        serviceType === "Fast"
          ? "Skips select intermediate halts; live departure time unverified."
          : serviceType === "Semi-Fast"
            ? "Mixed halt pattern; live departure time unverified."
            : "All-station halt pattern; live departure time unverified.",
    };
  });
}

function pickCoaches(
  line: RailwayLineId,
  eligible: readonly CoachCategory[],
  preference: JourneyPlanRequest["preference"],
): { category: CoachCategory; coachNumbers: number[] } {
  const config = getCoachConfiguration(line, 12);
  const cats =
    preference === "accessible" && eligible.includes("divyangjan") ? (["divyangjan"] as const) : eligible;
  const matching = config.coaches.filter((c) => cats.includes(c.category));
  const fallback = matching.length > 0 ? matching : config.coaches.filter((c) => c.category === "general");
  const primaryCategory = fallback[0]?.category ?? "general";
  const middle = fallback.filter((c) => c.coachNumber >= 4 && c.coachNumber <= 10).slice(0, 3);
  const chosen = (middle.length > 0 ? middle : fallback.slice(0, 3)).map((c) => c.coachNumber);
  return { category: primaryCategory, coachNumbers: chosen.length > 0 ? chosen : [5, 7] };
}

export function planJourneyLocally(request: JourneyPlanRequest): JourneyPlanResponse {
  const originCode = request.originStationCode.trim().toUpperCase();
  const destinationCode = request.destinationStationCode.trim().toUpperCase();
  const originMeta = STATION_MAP.get(originCode);
  const destMeta = STATION_MAP.get(destinationCode);
  const updatedAtIso = new Date().toISOString();
  const honestyNotice =
    "Routes are computed strictly from the verified RailPulse Mumbai corridor dataset. Departure times, travel durations, and live train availability are never fabricated.";

  if (!originMeta || !destMeta || originCode === destinationCode) {
    return {
      originStationCode: originCode,
      destinationStationCode: destinationCode,
      departurePeriod: request.departurePeriod,
      preference: request.preference,
      eligibleCategories: request.eligibleCategories,
      activeComparisonMode: request.comparisonMode,
      isRouteSupported: false,
      unsupportedReason:
        originCode === destinationCode
          ? "Origin and destination stations must be different."
          : "Selected station is not in the supported Mumbai railway dataset.",
      alternatives: [],
      isDemoData: request.isSimulated,
      honestyNotice,
      updatedAtIso,
    };
  }

  const paths = findCandidatePaths(originCode, destinationCode);
  if (paths.length === 0) {
    return {
      originStationCode: originCode,
      destinationStationCode: destinationCode,
      departurePeriod: request.departurePeriod,
      preference: request.preference,
      eligibleCategories: request.eligibleCategories,
      activeComparisonMode: request.comparisonMode,
      isRouteSupported: false,
      unsupportedReason: `No supported route found between ${originMeta.name} (${originCode}) and ${destMeta.name} (${destinationCode}).`,
      alternatives: [],
      isDemoData: request.isSimulated,
      honestyNotice,
      updatedAtIso,
    };
  }

  const built: JourneyAlternative[] = paths.map((segments, idx) => {
    const legs: JourneyLeg[] = segments.map((seg, segIdx) => {
      const fromCode = seg.stationCodes[0]!;
      const toCode = seg.stationCodes[seg.stationCodes.length - 1]!;
      const fromMeta = STATION_MAP.get(fromCode)!;
      const toMeta = STATION_MAP.get(toCode)!;
      const lineMeta = RAILWAY_LINES[seg.line];
      const stopCount = Math.max(1, seg.stationCodes.length - 1);

      const densityScore = request.isSimulated
        ? Math.max(12, Math.min(92, Math.round(LINE_BASE_DENSITY[seg.line] * PERIOD_FACTOR[request.departurePeriod])))
        : null;
      const crowdLevel: CrowdLevel = densityScore === null ? "unknown" : scoreToCrowdLevel(densityScore);
      const coachRec = pickCoaches(seg.line, request.eligibleCategories, request.preference);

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
        estimatedCrowdLevel: crowdLevel,
        estimatedDensityScore: densityScore,
        confidence: request.isSimulated ? 0.78 : 0,
        freshnessStatus: request.isSimulated ? "fresh" : "offline",
        informationKind: request.isSimulated ? "simulated" : "observed",
        observationCount: request.isSimulated ? 4 : 0,
        recommendedCoachCategory: coachRec.category,
        recommendedCoachNumbers: coachRec.coachNumbers,
        alternativeTrainOptions: buildAlternativeOptions(seg.line, stopCount, densityScore, request.isSimulated),
      };
    });

    const totalStops = legs.reduce((s, l) => s + l.stopCount, 0);
    const transferCount = Math.max(0, legs.length - 1);
    const interchangeStations = legs.slice(0, -1).map((l) => {
      const meta = STATION_MAP.get(l.toStationCode)!;
      return { code: meta.code, name: meta.name, nameMr: meta.nameMr };
    });

    const scored = legs.filter((l) => l.estimatedDensityScore !== null);
    const overallDensityScore =
      scored.length === 0
        ? null
        : Math.round(scored.reduce((s, l) => s + (l.estimatedDensityScore ?? 0), 0) / scored.length);
    const overallCrowdLevel = overallDensityScore === null ? "unknown" : scoreToCrowdLevel(overallDensityScore);
    const transferPenalty = request.preference === "minimal_transfers" ? 22 : 14;
    const balancedScore = Number(
      (totalStops * 8 + transferCount * transferPenalty + (overallDensityScore ?? 50) * 0.65).toFixed(2),
    );

    return {
      journeyId: `jrn-${originCode.toLowerCase()}-${destinationCode.toLowerCase()}-${idx + 1}`,
      comparisonTags: [],
      totalStops,
      transferCount,
      interchangeStations,
      legs,
      overallCrowdLevel,
      overallDensityScore,
      overallConfidence: request.isSimulated ? 0.78 : 0,
      freshnessStatus: request.isSimulated ? "fresh" : "offline",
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

  const fastestWinner = [...built].sort(
    (a, b) => a.totalStops * 10 + a.transferCount * 15 - (b.totalStops * 10 + b.transferCount * 15),
  )[0];
  const lessCrowdedWinner = [...built].sort(
    (a, b) => (a.overallDensityScore ?? 999) - (b.overallDensityScore ?? 999) || a.transferCount - b.transferCount,
  )[0];
  const balancedWinner = [...built].sort((a, b) => a.balancedScore - b.balancedScore)[0];

  for (const alt of built) {
    const tags: JourneyComparisonMode[] = [];
    if (fastestWinner && alt.journeyId === fastestWinner.journeyId) tags.push("fastest");
    if (lessCrowdedWinner && alt.journeyId === lessCrowdedWinner.journeyId) tags.push("less_crowded");
    if (balancedWinner && alt.journeyId === balancedWinner.journeyId) tags.push("balanced");
    alt.comparisonTags = tags;

    const parts: string[] = [
      alt.transferCount === 0
        ? `Direct single-corridor route (${alt.totalStops} stop${alt.totalStops === 1 ? "" : "s"}).`
        : `${alt.transferCount} interchange${alt.transferCount === 1 ? "" : "s"} via ${alt.interchangeStations.map((s) => s.name).join(" & ")} (${alt.totalStops} total stops).`,
    ];
    parts.push(
      alt.overallDensityScore === null
        ? "Live doorway crowd telemetry is currently uncollected for this corridor."
        : `Estimated ${alt.overallCrowdLevel} congestion (${alt.overallDensityScore}/100, simulated).`,
    );
    if (tags.includes("fastest")) parts.push("Ranked fastest by minimal stops and transfers.");
    if (tags.includes("less_crowded")) parts.push("Comparatively lighter estimated boarding load.");
    if (tags.includes("balanced")) parts.push("Best overall trade-off between stops and congestion.");
    alt.recommendationExplanation = parts.join(" ");
  }

  built.sort((a, b) => {
    if (request.comparisonMode === "fastest") {
      return a.totalStops * 10 + a.transferCount * 15 - (b.totalStops * 10 + b.transferCount * 15);
    }
    if (request.comparisonMode === "less_crowded") {
      return (a.overallDensityScore ?? 999) - (b.overallDensityScore ?? 999) || a.transferCount - b.transferCount;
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

export async function requestJourneyPlan(request: JourneyPlanRequest): Promise<JourneyPlanResponse> {
  if (request.isSimulated || !process.env.NEXT_PUBLIC_API_BASE_URL) {
    return planJourneyLocally(request);
  }

  const baseUrl = getWebEnv().NEXT_PUBLIC_API_BASE_URL;
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/v1/journeys/plan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    throw new Error(`Journey plan request failed (${res.status}).`);
  }

  const payload = (await res.json()) as { data?: unknown };
  const parsed = JourneyPlanResponseSchema.safeParse(payload.data ?? payload);
  if (!parsed.success) {
    throw new Error("Invalid journey plan response from API.");
  }

  return parsed.data;
}
