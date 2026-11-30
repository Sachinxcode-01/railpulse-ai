import { COACH_CATEGORY_META, CROWD_LEVEL_META, type CoachCategory } from "@railpulse/constants";
import type {
  CoachObservation,
  CoachRecommendationItem,
  CoachRecommendationsResponse,
  Direction,
} from "@railpulse/contracts";
import { filterExpiredObservations } from "../coach-occupancy/coach-occupancy.repository";

export const MIN_RECOMMENDATION_CONFIDENCE = 0.45;
export const SIMILAR_SUITABILITY_BAND = 6;

const SCORING_METHODOLOGY =
  "suitabilityScore = clamp(0..100, round((100 - densityScore)*0.55 + confidence*100*0.25 + freshnessFactor*100*0.12 + consistency*100*0.08)). Coaches within 6 points of top suitability form a load-distribution band.";

const SAFETY_DISCLAIMER =
  "Comparative guidance only — never guarantees safe boarding or passenger safety. Stand behind the yellow safety line until the train stops completely, and never run along the platform or board a moving train.";

export interface RecommendationEngineInput {
  trainId: string;
  trainCode: string;
  direction: Direction;
  coaches: readonly CoachObservation[];
  eligibleCategory?: CoachCategory;
  trainAvailable?: boolean;
  consistencyScore?: number;
  distributionSeed?: number;
  isDemoData: boolean;
  nowMs?: number;
}

export function generateCoachRecommendations(
  input: RecommendationEngineInput,
): CoachRecommendationsResponse {
  const nowMs = input.nowMs ?? Date.now();
  const trainAvailable = input.trainAvailable ?? true;
  const consistency = Math.max(0.2, Math.min(1, input.consistencyScore ?? 0.85));

  if (!trainAvailable) {
    return {
      trainId: input.trainId,
      trainCode: input.trainCode,
      direction: input.direction,
      ...(input.eligibleCategory ? { eligibleCategory: input.eligibleCategory } : {}),
      status: "train_unavailable",
      primaryRecommendation: null,
      alternatives: [],
      lastUpdatedIso: null,
      overallConfidence: 0,
      dataLimitations: ["Selected train service is currently unavailable or cancelled."],
      safetyDisclaimer: SAFETY_DISCLAIMER,
      scoringMethodology: SCORING_METHODOLOGY,
      isDemoData: input.isDemoData,
    };
  }

  // 1. Expire stale observations
  const activeCoaches = filterExpiredObservations(input.coaches, nowMs);

  // 2. Strictly enforce coach eligibility (never recommend incompatible categories)
  const categoryEligible = input.eligibleCategory
    ? activeCoaches.filter((c) => c.category === input.eligibleCategory)
    : activeCoaches.filter((c) => c.category !== "luggage");

  const limitations: string[] = [];

  if (categoryEligible.length === 0) {
    return {
      trainId: input.trainId,
      trainCode: input.trainCode,
      direction: input.direction,
      ...(input.eligibleCategory ? { eligibleCategory: input.eligibleCategory } : {}),
      status: "insufficient_data",
      primaryRecommendation: null,
      alternatives: [],
      lastUpdatedIso: null,
      overallConfidence: 0,
      dataLimitations: ["No coaches matching the selected eligible category exist on this rake."],
      safetyDisclaimer: SAFETY_DISCLAIMER,
      scoringMethodology: SCORING_METHODOLOGY,
      isDemoData: input.isDemoData,
    };
  }

  const unknownOrExpiredCount = categoryEligible.filter(
    (c) => c.crowdLevel === "unknown" || c.densityScore === null,
  ).length;
  const lowConfidenceCount = categoryEligible.filter(
    (c) => c.densityScore !== null && c.confidence < MIN_RECOMMENDATION_CONFIDENCE,
  ).length;

  if (unknownOrExpiredCount > 0) {
    limitations.push(
      `${unknownOrExpiredCount} eligible coach(es) have missing or expired observations and were excluded.`,
    );
  }
  if (lowConfidenceCount > 0) {
    limitations.push(
      `${lowConfidenceCount} eligible coach(es) have low confidence (<45%) and were excluded.`,
    );
  }
  if (consistency < 0.65) {
    limitations.push(
      "Conflicting recent observations detected; suitability confidence has been reduced.",
    );
  }
  if (input.isDemoData) {
    limitations.push("Simulated demonstration dataset — not live railway telemetry.");
  } else {
    limitations.push(
      "Image-based estimates reflect visible doorway density only, not full interior occupancy.",
    );
  }

  // 3. Filter to reliable eligible coaches
  const candidates = categoryEligible.filter(
    (c) =>
      c.crowdLevel !== "unknown" &&
      c.densityScore !== null &&
      c.confidence >= MIN_RECOMMENDATION_CONFIDENCE,
  );

  if (candidates.length === 0) {
    return {
      trainId: input.trainId,
      trainCode: input.trainCode,
      direction: input.direction,
      ...(input.eligibleCategory ? { eligibleCategory: input.eligibleCategory } : {}),
      status: "insufficient_data",
      primaryRecommendation: null,
      alternatives: [],
      lastUpdatedIso: null,
      overallConfidence: 0,
      dataLimitations: [
        ...limitations,
        "Insufficient reliable observations to recommend an eligible coach.",
      ],
      safetyDisclaimer: SAFETY_DISCLAIMER,
      scoringMethodology: SCORING_METHODOLOGY,
      isDemoData: input.isDemoData,
    };
  }

  // 4. Score candidates deterministically
  const scored: CoachRecommendationItem[] = candidates.map((coach) => {
    const density = coach.densityScore ?? 50;
    const updatedAtMs = Date.parse(coach.updatedAtIso);
    const ageMin =
      coach.informationKind === "simulated" || Number.isNaN(updatedAtMs)
        ? 0
        : Math.max(0, (nowMs - updatedAtMs) / 60_000);
    const freshnessFactor = Math.exp(-ageMin / 15);

    const rawScore =
      (100 - density) * 0.55 +
      coach.confidence * 100 * 0.25 +
      freshnessFactor * 100 * 0.12 +
      consistency * 100 * 0.08;
    const suitabilityScore = Math.min(100, Math.max(0, Math.round(rawScore)));

    const catLabel = COACH_CATEGORY_META[coach.category].label;
    const levelLabel = CROWD_LEVEL_META[coach.crowdLevel].label;
    const reasoning = [
      `Eligible category: ${catLabel} (${input.direction} service)`,
      `${levelLabel} (${density}/100 comparative doorway density)`,
      `${Math.round(coach.confidence * 100)}% observation confidence · ${coach.reportCount} recent report(s)`,
    ];

    return {
      coachNumber: coach.coachNumber,
      category: coach.category,
      crowdLevel: coach.crowdLevel,
      densityScore: coach.densityScore,
      confidence: coach.confidence,
      suitabilityScore,
      reasoning,
      updatedAtIso: coach.updatedAtIso,
      informationKind: coach.informationKind,
      isTieDistributed: false,
    };
  });

  scored.sort(
    (a, b) => b.suitabilityScore - a.suitabilityScore || a.coachNumber - b.coachNumber,
  );

  // 5. Distribute primary recommendation across similarly suitable coaches
  const topScore = scored[0]!.suitabilityScore;
  const band = scored.filter((c) => topScore - c.suitabilityScore <= SIMILAR_SUITABILITY_BAND);
  const isDistributed = band.length > 1;
  const seed = Math.abs(Math.floor(input.distributionSeed ?? 0));
  const chosenIndex = band.length > 0 ? seed % band.length : 0;
  const chosenPrimary = band[chosenIndex] ?? scored[0]!;

  const primaryRecommendation: CoachRecommendationItem = {
    ...chosenPrimary,
    isTieDistributed: isDistributed,
    reasoning: isDistributed
      ? [
          ...chosenPrimary.reasoning,
          `Load-distributed across ${band.length} similarly suitable coaches to prevent crowding one doorway.`,
        ]
      : chosenPrimary.reasoning,
  };

  const alternatives = scored
    .filter((c) => c.coachNumber !== primaryRecommendation.coachNumber)
    .slice(0, 3)
    .map((c) => ({ ...c, isTieDistributed: isDistributed }));

  const latestMs = Math.max(...scored.map((c) => Date.parse(c.updatedAtIso) || nowMs));
  const avgConfidence = Number(
    (
      (scored.slice(0, 3).reduce((acc, c) => acc + c.confidence, 0) /
        Math.min(3, scored.length)) *
      Math.max(0.6, consistency)
    ).toFixed(3),
  );

  return {
    trainId: input.trainId,
    trainCode: input.trainCode,
    direction: input.direction,
    ...(input.eligibleCategory ? { eligibleCategory: input.eligibleCategory } : {}),
    status: "recommended",
    primaryRecommendation,
    alternatives,
    lastUpdatedIso: new Date(latestMs).toISOString(),
    overallConfidence: avgConfidence,
    dataLimitations: limitations,
    safetyDisclaimer: SAFETY_DISCLAIMER,
    scoringMethodology: SCORING_METHODOLOGY,
    isDemoData: input.isDemoData,
  };
}
