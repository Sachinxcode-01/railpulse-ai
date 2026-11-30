import { scoreToCrowdLevel, type CrowdLevel } from "@railpulse/constants";
import type { AggregatedCoachSnapshot, DataSource } from "@railpulse/contracts";

export interface IndividualCrowdObservation {
  reportId: string;
  trainCode: string;
  coachNumber: number;
  crowdLevel: Exclude<CrowdLevel, "unknown">;
  source: DataSource;
  imageQualityScore?: number;
  observedAtIso: string;
  isSimulated: boolean;
}

const LEVEL_TO_SCORE: Record<Exclude<CrowdLevel, "unknown">, number> = {
  low: 20,
  moderate: 48,
  high: 74,
  severe: 92,
};

const SOURCE_RELIABILITY: Record<DataSource, number> = {
  ai_visible_estimate: 0.88,
  commuter_report: 0.78,
  demo_simulation: 0.75,
};

export const HALF_LIFE_MINUTES = 12;
export const MAX_OBSERVATION_AGE_MINUTES = 30;
export const SNAPSHOT_TTL_MINUTES = 30;

export function aggregateCoachObservations(
  observations: readonly IndividualCrowdObservation[],
  options: {
    trainCode: string;
    coachNumber: number;
    includeSimulated: boolean;
    nowMs?: number;
  },
): AggregatedCoachSnapshot {
  const nowMs = options.nowMs ?? Date.now();

  // Strictly isolate simulated observations from genuine commuter/AI observations.
  const isolated = observations.filter((obs) => {
    const simulated = obs.isSimulated || obs.source === "demo_simulation";
    return options.includeSimulated ? simulated : !simulated;
  });

  // Expire stale observations (> 30 min)
  const fresh = isolated.filter((obs) => {
    const ts = Date.parse(obs.observedAtIso);
    if (Number.isNaN(ts)) return false;
    const ageMin = (nowMs - ts) / 60_000;
    return ageMin >= -2 && ageMin <= MAX_OBSERVATION_AGE_MINUTES;
  });

  const expiresAtIso = new Date(nowMs + SNAPSHOT_TTL_MINUTES * 60_000).toISOString();

  if (fresh.length === 0) {
    return {
      trainCode: options.trainCode,
      coachNumber: options.coachNumber,
      crowdLevel: "unknown",
      densityScore: null,
      confidence: 0,
      observationCount: 0,
      informationKind: options.includeSimulated ? "simulated" : "observed",
      isDemoData: options.includeSimulated,
      updatedAtIso: new Date(nowMs).toISOString(),
      expiresAtIso,
    };
  }

  let weightedScoreSum = 0;
  let weightSum = 0;
  let reliabilityWeightedSum = 0;

  const scored = fresh.map((obs) => {
    const ts = Date.parse(obs.observedAtIso);
    const ageMin = Math.max(0, (nowMs - ts) / 60_000);
    const recencyWeight = Math.exp(-ageMin / HALF_LIFE_MINUTES);
    const baseReliability = SOURCE_RELIABILITY[obs.source];
    const qualityFactor =
      obs.source === "ai_visible_estimate" && obs.imageQualityScore !== undefined
        ? Math.max(0.25, Math.min(1, obs.imageQualityScore))
        : 1;
    const effectiveReliability = baseReliability * qualityFactor;
    const weight = recencyWeight * effectiveReliability;
    const score = LEVEL_TO_SCORE[obs.crowdLevel];

    weightedScoreSum += score * weight;
    weightSum += weight;
    reliabilityWeightedSum += effectiveReliability * recencyWeight;

    return { score, weight, recencyWeight, observedAtMs: ts };
  });

  const meanScore = weightSum > 0 ? weightedScoreSum / weightSum : 0;
  const densityScore = Math.min(100, Math.max(0, Math.round(meanScore)));

  // Consistency: penalize high variance between concurrent reports
  const variance =
    weightSum > 0
      ? scored.reduce((acc, s) => acc + s.weight * (s.score - meanScore) ** 2, 0) / weightSum
      : 0;
  const stdDev = Math.sqrt(variance);
  const consistencyFactor = Math.max(0.45, 1 - stdDev / 65);

  const avgReliability =
    scored.reduce((acc, s) => acc + s.recencyWeight, 0) > 0
      ? reliabilityWeightedSum / scored.reduce((acc, s) => acc + s.recencyWeight, 0)
      : 0.5;

  // Observation count boost (1 obs -> 0.82x, 2 -> 0.92x, 3+ -> 1.0x)
  const countFactor = fresh.length >= 3 ? 1 : fresh.length === 2 ? 0.92 : 0.82;
  const maxRecency = Math.max(...scored.map((s) => s.recencyWeight));

  const rawConfidence = avgReliability * consistencyFactor * countFactor * Math.max(0.55, maxRecency);
  const confidence = Number(Math.min(0.95, Math.max(0.15, rawConfidence)).toFixed(3));

  const latestMs = Math.max(...scored.map((s) => s.observedAtMs));

  return {
    trainCode: options.trainCode,
    coachNumber: options.coachNumber,
    crowdLevel: scoreToCrowdLevel(densityScore),
    densityScore,
    confidence,
    observationCount: fresh.length,
    informationKind: options.includeSimulated ? "simulated" : "observed",
    isDemoData: options.includeSimulated,
    updatedAtIso: new Date(latestMs).toISOString(),
    expiresAtIso,
  };
}
