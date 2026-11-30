"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  Clock,
  FlaskConical,
  Info,
  Route,
  Search,
  ShieldAlert,
  Sparkles,
  TrainFront,
} from "lucide-react";
import {
  COACH_CATEGORY_META,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type CoachCategory,
} from "@railpulse/constants";
import type {
  DeparturePeriod,
  JourneyAlternative,
  JourneyComparisonMode,
  JourneyPlanResponse,
  TravelPreference,
} from "@railpulse/contracts";
import { InteractiveSurface, SpotlightCard } from "@/components/motion/primitives";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { FormField, Input, Select } from "@/components/ui/form-controls";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { AnimatedRouteViz } from "./animated-route-viz";
import { requestJourneyPlan } from "./planner-client";

const DEPARTURE_PERIODS: readonly { value: DeparturePeriod; label: string }[] = [
  { value: "now", label: "Depart Now" },
  { value: "morning_peak", label: "Morning Peak (08:00–11:00)" },
  { value: "midday", label: "Midday Off-Peak (12:00–16:00)" },
  { value: "evening_peak", label: "Evening Peak (17:30–21:00)" },
  { value: "late_night", label: "Late Night (22:00+)" },
];

const TRAVEL_PREFERENCES: readonly { value: TravelPreference; label: string }[] = [
  { value: "balanced", label: "Balanced Route & Crowd" },
  { value: "fastest", label: "Fastest Available" },
  { value: "less_crowded", label: "Less Crowded" },
  { value: "minimal_transfers", label: "Minimal Transfers" },
  { value: "accessible", label: "Accessible (Divyangjan)" },
];

const COMPARISON_MODES: readonly {
  value: JourneyComparisonMode;
  label: string;
  description: string;
}[] = [
    {
      value: "fastest",
      label: "Fastest",
      description: "Fewest stops & transfers in verified corridor topology",
    },
    {
      value: "less_crowded",
      label: "Less Crowded",
      description: "Lowest estimated boarding congestion",
    },
    {
      value: "balanced",
      label: "Balanced",
      description: "Combined stop count, transfer & crowd trade-off",
    },
  ];

const ALL_CATEGORIES: readonly CoachCategory[] = [
  "general",
  "ladies",
  "first_class",
  "divyangjan",
  "luggage",
];

const COMPARISON_TAG_META: Record<
  JourneyComparisonMode,
  { label: string; className: string }
> = {
  fastest: {
    label: "FASTEST",
    className: "border-electric-cyan/45 bg-electric-cyan/12 text-electric-cyan",
  },
  less_crowded: {
    label: "LESS CROWDED",
    className: "border-crowd-low/45 bg-crowd-low/12 text-crowd-low",
  },
  balanced: {
    label: "BALANCED",
    className: "border-electric-blue/45 bg-electric-blue/12 text-electric-blue",
  },
};

export function JourneyPlannerWorkflow() {
  const { useDemoAdapter, setUseDemoAdapter } = useUiStore();

  const [originCode, setOriginCode] = useState("CCG");
  const [destinationCode, setDestinationCode] = useState("TNA");
  const [stationSearch, setStationSearch] = useState("");
  const [departurePeriod, setDeparturePeriod] = useState<DeparturePeriod>("morning_peak");
  const [preference, setPreference] = useState<TravelPreference>("balanced");
  const [eligibleCategories, setEligibleCategories] = useState<CoachCategory[]>(["general"]);
  const [comparisonMode, setComparisonMode] = useState<JourneyComparisonMode>("balanced");

  const [plan, setPlan] = useState<JourneyPlanResponse | null>(null);
  const [selectedJourneyId, setSelectedJourneyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function runPlan() {
      setLoading(true);
      setErrorMessage(null);
      try {
        const result = await requestJourneyPlan({
          originStationCode: originCode,
          destinationStationCode: destinationCode,
          departurePeriod,
          preference,
          eligibleCategories,
          comparisonMode,
          isSimulated: useDemoAdapter,
        });
        if (!cancelled) {
          setPlan(result);
          setSelectedJourneyId(result.alternatives[0]?.journeyId ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : "Failed to compute journeys.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void runPlan();
    return () => {
      cancelled = true;
    };
  }, [
    originCode,
    destinationCode,
    departurePeriod,
    preference,
    eligibleCategories,
    comparisonMode,
    useDemoAdapter,
  ]);

  function toggleCategory(cat: CoachCategory) {
    setEligibleCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length === 1 ? prev : prev.filter((c) => c !== cat);
      }
      return [...prev, cat];
    });
  }

  function swapStations() {
    setOriginCode(destinationCode);
    setDestinationCode(originCode);
  }

  const filteredStations = stationSearch.trim()
    ? MUMBAI_STATIONS.filter((st) => {
      const q = stationSearch.trim().toLowerCase();
      return (
        st.name.toLowerCase().includes(q) ||
        st.code.toLowerCase().includes(q) ||
        st.nameMr.includes(stationSearch.trim())
      );
    })
    : MUMBAI_STATIONS;

  const activeJourney: JourneyAlternative | undefined =
    plan?.alternatives.find((a) => a.journeyId === selectedJourneyId) ?? plan?.alternatives[0];

  return (
    <div className="space-y-6">
      {/* Header & Demo Adapter Switch */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <MonoLabel>CROWD-AWARE JOURNEY PLANNER</MonoLabel>
            <span
              className={cn(
                "rounded border px-2 py-0.5 font-mono text-[10px] font-semibold",
                useDemoAdapter
                  ? "border-crowd-moderate/45 bg-crowd-moderate/12 text-crowd-moderate"
                  : "border-electric-cyan/45 bg-electric-cyan/12 text-electric-cyan",
              )}
            >
              {useDemoAdapter ? "SIMULATED CROWD PREVIEW" : "VERIFIED NETWORK TOPOLOGY"}
            </span>
          </div>
          <Heading as="h1" size="xl">
            Plan a Crowd-Aware Suburban Journey
          </Heading>
          <Text variant="muted" className="max-w-2xl text-sm">
            Compare supported Mumbai suburban routes by stops, interchanges, and doorway crowd
            observations—without fabricated departure times or travel durations.
          </Text>
        </div>

        <Button
          type="button"
          variant={useDemoAdapter ? "primary" : "outline"}
          size="sm"
          onClick={() => setUseDemoAdapter(!useDemoAdapter)}
          className="cursor-pointer gap-2"
        >
          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{useDemoAdapter ? "Simulated Crowd: ON" : "Preview Simulated Crowd"}</span>
        </Button>
      </div>

      {/* Honesty Notice Banner */}
      <Panel className="flex items-start gap-3 border-(--rp-accent)/30 bg-(--rp-accent-soft)">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-(--rp-accent)" aria-hidden="true" />
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-(--rp-text)">
            Verified Topology · No Fabricated Timetables
          </p>
          <p className="text-(--rp-text-muted)">
            Routes are calculated strictly from the supported WR, CR, HR, and TH station dataset.
            Live departure times, running durations, and live train availability are never
            fabricated.
          </p>
        </div>
      </Panel>

      {/* Commuter Selection Form */}
      <Card className="p-4 sm:p-6">
        <div className="mb-4">
          <FormField label="Quick Station Search (Name, Code, or Marathi)" htmlFor="planner-station-search">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-(--rp-text-muted)"
                aria-hidden="true"
              />
              <Input
                id="planner-station-search"
                type="search"
                placeholder="Search e.g. Dadar, DR, Thane, दादर..."
                value={stationSearch}
                onChange={(e) => setStationSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </FormField>
          {stationSearch.trim().length > 0 && filteredStations.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {filteredStations.slice(0, 6).map((st) => (
                <div key={st.code} className="inline-flex items-center gap-1 rounded-md border border-(--rp-border) bg-(--rp-surface) px-2 py-1 text-[11px]">
                  <span className="font-mono font-semibold text-(--rp-text)">{st.code}</span>
                  <span className="text-(--rp-text-muted)">{st.name}</span>
                  <button
                    type="button"
                    onClick={() => setOriginCode(st.code)}
                    className="ml-1 cursor-pointer rounded bg-(--rp-accent-soft) px-1.5 py-0.5 font-mono text-[10px] font-semibold text-(--rp-accent)"
                  >
                    Origin
                  </button>
                  <button
                    type="button"
                    onClick={() => setDestinationCode(st.code)}
                    className="cursor-pointer rounded bg-(--rp-bg-elevated) px-1.5 py-0.5 font-mono text-[10px] font-semibold text-(--rp-text)"
                  >
                    Dest
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <FormField label="Origin Station" htmlFor="planner-origin">
              <Select
                id="planner-origin"
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
              >
                {MUMBAI_STATIONS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name} ({st.code}) · {st.lines.join("/")}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="flex justify-center md:col-span-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={swapStations}
              aria-label="Swap origin and destination stations"
              className="w-full cursor-pointer gap-1.5 md:w-auto"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              <span className="md:hidden">Swap Stations</span>
            </Button>
          </div>

          <div className="md:col-span-5">
            <FormField label="Destination Station" htmlFor="planner-destination">
              <Select
                id="planner-destination"
                value={destinationCode}
                onChange={(e) => setDestinationCode(e.target.value)}
              >
                {MUMBAI_STATIONS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name} ({st.code}) · {st.lines.join("/")}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="md:col-span-6">
            <FormField label="Preferred Departure Period" htmlFor="planner-period">
              <Select
                id="planner-period"
                value={departurePeriod}
                onChange={(e) => setDeparturePeriod(e.target.value as DeparturePeriod)}
              >
                {DEPARTURE_PERIODS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>

          <div className="md:col-span-6">
            <FormField label="Travel Preference" htmlFor="planner-preference">
              <Select
                id="planner-preference"
                value={preference}
                onChange={(e) => setPreference(e.target.value as TravelPreference)}
              >
                {TRAVEL_PREFERENCES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
        </div>

        {/* Eligible Coach Categories */}
        <div className="mt-5 border-t border-(--rp-border) pt-4">
          <MonoLabel className="mb-2 block">ELIGIBLE COACH CATEGORIES</MonoLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Eligible coach categories">
            {ALL_CATEGORIES.map((cat) => {
              const active = eligibleCategories.includes(cat);
              const meta = COACH_CATEGORY_META[cat];
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleCategory(cat)}
                  className={cn(
                    "min-h-9 cursor-pointer rounded-lg border px-3 font-mono text-xs font-semibold transition-colors",
                    active
                      ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                      : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                  )}
                >
                  {meta.shortTag} · {meta.label}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Comparison Mode Tabs */}
      <div
        className="grid gap-2 sm:grid-cols-3"
        role="tablist"
        aria-label="Journey comparison modes"
      >
        {COMPARISON_MODES.map((mode) => {
          const isActive = comparisonMode === mode.value;
          return (
            <button
              key={mode.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setComparisonMode(mode.value)}
              className={cn(
                "cursor-pointer rounded-xl border p-3.5 text-left transition-all",
                isActive
                  ? "border-(--rp-accent) bg-(--rp-accent-soft) shadow-(--rp-shadow-glow)"
                  : "border-(--rp-border) bg-(--rp-bg-elevated) hover:border-(--rp-accent)/40",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-(--rp-text)">
                  {mode.label}
                </span>
                {isActive && (
                  <span className="h-2 w-2 rounded-full bg-(--rp-accent)" aria-hidden="true" />
                )}
              </div>
              <p className="mt-1 text-xs text-(--rp-text-muted)">{mode.description}</p>
            </button>
          );
        })}
      </div>

      {/* Results Area */}
      {errorMessage ? (
        <ErrorState
          title="Unable to compute journey alternatives"
          description={errorMessage}
        />
      ) : loading && !plan ? (
        <Panel className="py-10 text-center text-xs text-(--rp-text-muted)">
          Calculating supported railway routes...
        </Panel>
      ) : plan && !plan.isRouteSupported ? (
        <EmptyState
          icon={<Route className="h-5 w-5" aria-hidden="true" />}
          title="No supported route for this selection"
          description={plan.unsupportedReason ?? "Please choose two different supported stations."}
        />
      ) : plan && plan.alternatives.length > 0 ? (
        <div className="space-y-6">
          {/* Animated Route Visualization for Selected Journey */}
          {activeJourney && <AnimatedRouteViz journey={activeJourney} />}

          {/* Mobile-First Interactive Journey Cards */}
          <div className="space-y-4">
            {plan.alternatives.map((journey) => {
              const isSelected = activeJourney?.journeyId === journey.journeyId;
              return (
                <InteractiveSurface key={journey.journeyId}>
                  <SpotlightCard className="rounded-xl">
                    <Card
                      variant={isSelected ? "accent" : "interactive"}
                      className={cn(
                        "cursor-pointer p-4 transition-all sm:p-6",
                        isSelected && "ring-1 ring-(--rp-accent)",
                      )}
                      onClick={() => setSelectedJourneyId(journey.journeyId)}
                    >
                      <CardHeader className="p-0 pb-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {journey.comparisonTags.map((tag) => {
                                const meta = COMPARISON_TAG_META[tag];
                                return (
                                  <span
                                    key={tag}
                                    className={cn(
                                      "rounded border px-2 py-0.5 font-mono text-[10px] font-semibold",
                                      meta.className,
                                    )}
                                  >
                                    {meta.label}
                                  </span>
                                );
                              })}
                              {journey.legs.map((leg) => (
                                <span
                                  key={`${journey.journeyId}-line-${leg.legIndex}`}
                                  className="rounded border border-(--rp-border) bg-(--rp-surface) px-2 py-0.5 font-mono text-[10px] font-semibold text-(--rp-text)"
                                >
                                  {leg.line} · {RAILWAY_LINES[leg.line].shortName}
                                </span>
                              ))}
                            </div>

                            <CardTitle className="flex flex-wrap items-center gap-2 text-base sm:text-lg">
                              <span>
                                {journey.legs[0]?.fromStationName} →{" "}
                                {journey.legs[journey.legs.length - 1]?.toStationName}
                              </span>
                            </CardTitle>

                            <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
                              <span>
                                {journey.totalStops} stop{journey.totalStops === 1 ? "" : "s"}
                              </span>
                              <span>
                                {journey.transferCount === 0
                                  ? "Direct (0 transfers)"
                                  : `${journey.transferCount} interchange (${journey.interchangeStations.map((s) => s.code).join(", ")})`}
                              </span>
                              <span className="inline-flex items-center gap-1 text-(--rp-text-subtle)">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Live schedule unverified
                              </span>
                            </CardDescription>
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <CrowdBadge
                              level={journey.overallCrowdLevel}
                              {...(journey.overallDensityScore !== null
                                ? { densityScore: journey.overallDensityScore }
                                : {})}
                              size="sm"
                            />
                            <div className="flex items-center gap-2">
                              <FreshnessIndicator
                                status={journey.freshnessStatus}
                                label={
                                  journey.informationKind === "simulated"
                                    ? "SIMULATED"
                                    : journey.freshnessStatus.toUpperCase()
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-4 p-0">
                        {/* Recommendation Explanation */}
                        <div className="flex items-start gap-2 rounded-lg border border-(--rp-border) bg-(--rp-surface)/70 p-3 text-xs text-(--rp-text-muted)">
                          <Sparkles
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--rp-accent)"
                            aria-hidden="true"
                          />
                          <p>{journey.recommendationExplanation}</p>
                        </div>

                        {/* Confidence & Schedule Verification */}
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Panel className="space-y-1.5 p-3">
                            <MonoLabel>CROWD OBSERVATION CONFIDENCE</MonoLabel>
                            <ConfidenceIndicator confidence={journey.overallConfidence} compact />
                          </Panel>
                          <Panel className="flex items-start gap-2 p-3 text-[11px] text-(--rp-text-muted)">
                            <Info
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--rp-accent)"
                              aria-hidden="true"
                            />
                            <span>{journey.scheduleVerification.scheduleNote}</span>
                          </Panel>
                        </div>

                        {/* Leg-by-Leg Breakdown + Alternative Train Options */}
                        <div className="space-y-2.5 border-t border-(--rp-border) pt-3">
                          <MonoLabel>CORRIDOR LEGS &amp; ALTERNATIVE TRAIN OPTIONS</MonoLabel>
                          <div className="grid gap-3 md:grid-cols-2">
                            {journey.legs.map((leg) => (
                              <Panel key={`${journey.journeyId}-leg-${leg.legIndex}`} className="space-y-2 p-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-(--rp-text)">
                                    <TrainFront className="h-3.5 w-3.5 text-(--rp-accent)" aria-hidden="true" />
                                    LEG {leg.legIndex}: {leg.fromStationCode} → {leg.toStationCode} ({leg.line})
                                  </span>
                                  <CrowdBadge
                                    level={leg.estimatedCrowdLevel}
                                    {...(leg.estimatedDensityScore !== null
                                      ? { densityScore: leg.estimatedDensityScore }
                                      : {})}
                                    size="sm"
                                  />
                                </div>
                                <p className="text-[11px] text-(--rp-text-muted)">
                                  Stops: {leg.intermediateStationCodes.join(" → ")} · Recommended{" "}
                                  <strong className="text-(--rp-text)">
                                    {COACH_CATEGORY_META[leg.recommendedCoachCategory].label}
                                  </strong>{" "}
                                  coaches:{" "}
                                  <span className="font-mono text-(--rp-accent)">
                                    {leg.recommendedCoachNumbers.map((n) => `C${n}`).join(", ")}
                                  </span>
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {leg.alternativeTrainOptions.map((opt) => (
                                    <span
                                      key={`${leg.legIndex}-${opt.serviceType}`}
                                      title={opt.scheduleNote}
                                      className="rounded border border-(--rp-border) bg-(--rp-bg-elevated) px-2 py-0.5 font-mono text-[10px] text-(--rp-text-muted)"
                                    >
                                      {opt.label}:{" "}
                                      {opt.estimatedDensityScore === null
                                        ? "UNK"
                                        : `${opt.estimatedDensityScore}/100`}
                                    </span>
                                  ))}
                                </div>
                              </Panel>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </SpotlightCard>
                </InteractiveSurface>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
