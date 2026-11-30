"use client";

import { useMemo, useState } from "react";
import {
  HelpCircle,
  Info,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  COACH_CATEGORY_META,
  CROWD_LEVEL_META,
  type CoachCategory,
} from "@railpulse/constants";
import type {
  CoachObservation,
  CoachRecommendationItem,
  CoachRecommendationsResponse,
  TrainRadarSnapshot,
} from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

const ELIGIBLE_CATEGORIES: readonly CoachCategory[] = [
  "general",
  "ladies",
  "first_class",
  "divyangjan",
];

function scoreCoachClient(coach: CoachObservation, direction: "UP" | "DOWN"): CoachRecommendationItem {
  const density = coach.densityScore ?? 50;
  const updatedAtMs = Date.parse(coach.updatedAtIso);
  const ageMin =
    coach.informationKind === "simulated" || Number.isNaN(updatedAtMs)
      ? 0
      : Math.max(0, (Date.now() - updatedAtMs) / 60_000);
  const freshnessFactor = Math.exp(-ageMin / 15);
  const suitabilityScore = Math.min(
    100,
    Math.max(
      0,
      Math.round((100 - density) * 0.55 + coach.confidence * 100 * 0.25 + freshnessFactor * 100 * 0.12 + 8),
    ),
  );

  return {
    coachNumber: coach.coachNumber,
    category: coach.category,
    crowdLevel: coach.crowdLevel,
    densityScore: coach.densityScore,
    confidence: coach.confidence,
    suitabilityScore,
    reasoning: [
      `Eligible category: ${COACH_CATEGORY_META[coach.category].label} (${direction})`,
      `${CROWD_LEVEL_META[coach.crowdLevel].label} (${density}/100 doorway density)`,
      `${Math.round(coach.confidence * 100)}% confidence · ${coach.reportCount} report(s)`,
    ],
    updatedAtIso: coach.updatedAtIso,
    informationKind: coach.informationKind,
    isTieDistributed: false,
  };
}

export function buildClientRecommendations(
  snapshot: TrainRadarSnapshot,
  eligibleCategory: CoachCategory,
): CoachRecommendationsResponse {
  const safetyDisclaimer =
    "Comparative guidance only — never guarantees safe boarding or passenger safety. Stand behind the yellow line until the train halts, and never run along the platform or board a moving train.";
  const scoringMethodology =
    "Weighted suitability across crowd severity (55%), observation confidence (25%), freshness (12%), and consistency (8%), distributed across coaches within 6 points.";

  const eligible = snapshot.coaches.filter((c) => c.category === eligibleCategory);
  const reliable = eligible.filter(
    (c) => c.crowdLevel !== "unknown" && c.densityScore !== null && c.confidence >= 0.45,
  );

  const limitations: string[] = [];
  if (eligible.length > reliable.length) {
    limitations.push(
      `${eligible.length - reliable.length} eligible coach(es) excluded due to unknown, expired, or low-confidence (<45%) observations.`,
    );
  }
  if (snapshot.isDemoData) {
    limitations.push("Simulated demonstration dataset — not live railway telemetry.");
  }

  if (reliable.length === 0) {
    return {
      trainId: snapshot.trainId,
      trainCode: snapshot.trainCode,
      direction: snapshot.direction,
      eligibleCategory,
      status: "insufficient_data",
      primaryRecommendation: null,
      alternatives: [],
      lastUpdatedIso: null,
      overallConfidence: 0,
      dataLimitations: [
        ...limitations,
        "Insufficient reliable observations to generate an eligible coach recommendation.",
      ],
      safetyDisclaimer,
      scoringMethodology,
      isDemoData: snapshot.isDemoData,
    };
  }

  const scored = reliable
    .map((c) => scoreCoachClient(c, snapshot.direction))
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore || a.coachNumber - b.coachNumber);

  const topScore = scored[0]!.suitabilityScore;
  const band = scored.filter((c) => topScore - c.suitabilityScore <= 6);
  const distributed = band.length > 1;
  const primary: CoachRecommendationItem = {
    ...scored[0]!,
    isTieDistributed: distributed,
    reasoning: distributed
      ? [
          ...scored[0]!.reasoning,
          `Similarly suitable across ${band.length} coaches to distribute boarding load.`,
        ]
      : scored[0]!.reasoning,
  };

  const alternatives = scored
    .slice(1, 4)
    .map((c) => ({ ...c, isTieDistributed: distributed }));

  const avgConfidence = Number(
    (
      scored.slice(0, 3).reduce((acc, c) => acc + c.confidence, 0) /
      Math.min(3, scored.length)
    ).toFixed(3),
  );

  return {
    trainId: snapshot.trainId,
    trainCode: snapshot.trainCode,
    direction: snapshot.direction,
    eligibleCategory,
    status: "recommended",
    primaryRecommendation: primary,
    alternatives,
    lastUpdatedIso: primary.updatedAtIso,
    overallConfidence: avgConfidence,
    dataLimitations: limitations,
    safetyDisclaimer,
    scoringMethodology,
    isDemoData: snapshot.isDemoData,
  };
}

export function RecommendationPanel({ snapshot }: { snapshot: TrainRadarSnapshot }) {
  const [eligibleCategory, setEligibleCategory] = useState<CoachCategory>("general");

  const result = useMemo(
    () => buildClientRecommendations(snapshot, eligibleCategory),
    [snapshot, eligibleCategory],
  );

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader className="p-0 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-crowd-low" aria-hidden="true" />
              <CardTitle>Crowd-Aware Coach Recommendations</CardTitle>
              {result.lastUpdatedIso && <FreshnessIndicator updatedAt={result.lastUpdatedIso} />}
            </div>
            <CardDescription className="mt-1">
              Ranks only coaches matching your eligible category. Never recommends incompatible
              coaches.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Eligible coach category">
            {ELIGIBLE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setEligibleCategory(cat)}
                aria-pressed={eligibleCategory === cat}
                className={cn(
                  "min-h-8 cursor-pointer rounded-md border px-2.5 text-xs font-semibold transition-colors",
                  eligibleCategory === cat
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                )}
              >
                {COACH_CATEGORY_META[cat].label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-0">
        {result.status !== "recommended" || !result.primaryRecommendation ? (
          <Panel className="flex items-start gap-3 border-crowd-unknown/40 bg-crowd-unknown/10">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-crowd-unknown" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-display text-sm font-bold text-(--rp-text)">
                Insufficient Data / Unknown Recommendation
              </p>
              <Text variant="caption">
                {result.dataLimitations.join(" ")}
              </Text>
            </div>
          </Panel>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Primary Recommendation */}
            <Panel className="space-y-3 border-crowd-low/40 bg-crowd-low/8 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <MonoLabel>PRIMARY RECOMMENDED COACH</MonoLabel>
                <CrowdBadge
                  level={result.primaryRecommendation.crowdLevel}
                  {...(result.primaryRecommendation.densityScore !== null
                    ? { densityScore: result.primaryRecommendation.densityScore }
                    : {})}
                />
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xl font-bold text-(--rp-text)">
                  Coach {result.primaryRecommendation.coachNumber} (
                  {COACH_CATEGORY_META[result.primaryRecommendation.category].label})
                </span>
                <span className="font-mono text-xs font-semibold text-crowd-low">
                  Suitability {result.primaryRecommendation.suitabilityScore}/100
                </span>
              </div>

              <ConfidenceIndicator confidence={result.overallConfidence} />

              <ul className="space-y-1 text-xs text-(--rp-text-muted)">
                {result.primaryRecommendation.reasoning.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </Panel>

            {/* Alternative Coaches */}
            <div className="space-y-2.5 lg:col-span-6">
              <MonoLabel>ALTERNATIVE ELIGIBLE OPTIONS</MonoLabel>
              {result.alternatives.length === 0 ? (
                <Panel className="text-xs text-(--rp-text-muted)">
                  No additional reliable coaches in this category on the current rake.
                </Panel>
              ) : (
                result.alternatives.map((alt) => (
                  <Panel key={alt.coachNumber} className="flex items-center justify-between gap-3 p-3">
                    <div>
                      <span className="font-display text-xs font-bold text-(--rp-text)">
                        Coach {alt.coachNumber} ({COACH_CATEGORY_META[alt.category].label})
                      </span>
                      <p className="font-mono text-[11px] text-(--rp-text-muted)">
                        Suitability {alt.suitabilityScore}/100 · {Math.round(alt.confidence * 100)}%
                        conf
                      </p>
                    </div>
                    <CrowdBadge level={alt.crowdLevel} size="sm" compact />
                  </Panel>
                ))
              )}
            </div>
          </div>
        )}

        {/* Data Limitations & Safety Disclaimer */}
        <div className="grid gap-3 border-t border-(--rp-border) pt-3 text-xs sm:grid-cols-2">
          <div className="flex items-start gap-2 text-(--rp-text-muted)">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--rp-accent)" aria-hidden="true" />
            <div>
              <span className="font-semibold text-(--rp-text)">Data Limitations: </span>
              <span>
                {result.dataLimitations.length > 0
                  ? result.dataLimitations.join(" ")
                  : "All eligible coaches have recent observations."}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 text-(--rp-text-muted)">
            <ShieldAlert
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-crowd-moderate"
              aria-hidden="true"
            />
            <div>
              <span className="font-semibold text-(--rp-text)">Safety Notice: </span>
              <span>{result.safetyDisclaimer}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
