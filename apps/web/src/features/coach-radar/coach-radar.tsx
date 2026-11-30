"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  MinusCircle,
  PanelRightOpen,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import {
  COACH_CATEGORY_META,
  CROWD_LEVEL_META,
  type CoachCategory,
  type CrowdLevel,
} from "@railpulse/constants";
import type { CoachObservation, InformationKind, TrainRadarSnapshot } from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Button } from "@/components/ui/button";
import { Card, Panel } from "@/components/ui/card";
import { Drawer } from "@/components/ui/dialog";
import { CoachRadarSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

interface CoachRadarProps {
  snapshot: TrainRadarSnapshot | null;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

const LEVEL_ICONS: Record<CrowdLevel, typeof CheckCircle2> = {
  low: CheckCircle2,
  moderate: MinusCircle,
  high: AlertTriangle,
  severe: ShieldAlert,
  unknown: HelpCircle,
};

const INFO_KIND_META: Record<
  InformationKind,
  { label: string; badgeClass: string }
> = {
  observed: {
    label: "OBSERVED",
    badgeClass: "border-crowd-low/45 bg-crowd-low/12 text-crowd-low",
  },
  predicted: {
    label: "PREDICTED",
    badgeClass: "border-electric-blue/45 bg-electric-blue/12 text-electric-blue",
  },
  simulated: {
    label: "SIMULATED",
    badgeClass: "border-crowd-moderate/45 bg-crowd-moderate/12 text-crowd-moderate",
  },
};

const SOURCE_LABELS: Record<CoachObservation["source"], string> = {
  demo_simulation: "Demo Adapter",
  commuter_report: "Commuter Reports",
  ai_visible_estimate: "AWS AI Doorway",
};

const CATEGORY_FILTERS: readonly (CoachCategory | "all")[] = [
  "all",
  "general",
  "first_class",
  "ladies",
  "divyangjan",
  "luggage",
];

function formatRelativeShort(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "--";
  const sec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m`;
  return `${Math.round(min / 60)}h`;
}

function CoachCarSvg({
  isFirst,
  isLast,
  accentHex,
  densityScore,
}: {
  isFirst: boolean;
  isLast: boolean;
  accentHex: string;
  densityScore: number | null;
}) {
  const fillWidth = densityScore !== null ? Math.max(4, Math.round((densityScore / 100) * 86)) : 0;
  const bodyPath = isFirst
    ? "M 16 10 L 106 10 Q 110 10 110 14 L 110 38 Q 110 42 106 42 L 6 42 Q 2 42 4 36 L 10 14 Q 12 10 16 10 Z"
    : isLast
      ? "M 6 10 L 96 10 Q 100 10 102 14 L 108 36 Q 110 42 106 42 L 6 42 Q 2 42 2 38 L 2 14 Q 2 10 6 10 Z"
      : "M 6 10 L 106 10 Q 110 10 110 14 L 110 38 Q 110 42 106 42 L 6 42 Q 2 42 2 38 L 2 14 Q 2 10 6 10 Z";

  return (
    <svg viewBox="0 0 112 48" className="h-10 w-full" aria-hidden="true">
      <path
        d={bodyPath}
        fill={`${accentHex}1C`}
        stroke={accentHex}
        strokeWidth="1.75"
        className="transition-colors duration-300"
      />
      {/* Windows & Doorways */}
      <rect x="18" y="16" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.16" />
      <rect x="38" y="16" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.16" />
      <rect x="60" y="16" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.16" />
      <rect x="80" y="16" width="14" height="10" rx="2" fill="currentColor" fillOpacity="0.16" />
      {/* Smooth Density Bar */}
      <rect x="13" y="32" width="86" height="4.5" rx="2.25" fill="currentColor" fillOpacity="0.14" />
      {fillWidth > 0 && (
        <rect
          x="13"
          y="32"
          width={fillWidth}
          height="4.5"
          rx="2.25"
          fill={accentHex}
          className="transition-all duration-300"
        />
      )}
    </svg>
  );
}

export function CoachRadar({
  snapshot,
  isLoading = false,
  errorMessage = null,
  onRetry,
}: CoachRadarProps) {
  const [selectedCoachNumber, setSelectedCoachNumber] = useState<number>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CoachCategory | "all">("all");
  const coachButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const coaches = useMemo(() => snapshot?.coaches ?? [], [snapshot]);

  const activeCoach: CoachObservation | undefined =
    coaches.find((c) => c.coachNumber === selectedCoachNumber) ?? coaches[0];

  const eligibleBestNumbers = useMemo(() => {
    const eligible = coaches.filter((c) => {
      if (categoryFilter !== "all" && c.category !== categoryFilter) return false;
      return c.densityScore !== null && c.crowdLevel !== "unknown";
    });
    return new Set(
      [...eligible]
        .sort((a, b) => (a.densityScore ?? 100) - (b.densityScore ?? 100))
        .slice(0, 2)
        .map((c) => c.coachNumber),
    );
  }, [coaches, categoryFilter]);

  const handleCoachKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (coaches.length === 0) return;
    let targetIdx = -1;
    if (e.key === "ArrowRight") targetIdx = (idx + 1) % coaches.length;
    else if (e.key === "ArrowLeft") targetIdx = (idx - 1 + coaches.length) % coaches.length;
    else if (e.key === "Home") targetIdx = 0;
    else if (e.key === "End") targetIdx = coaches.length - 1;

    if (targetIdx >= 0) {
      e.preventDefault();
      const targetCoach = coaches[targetIdx];
      if (targetCoach) {
        setSelectedCoachNumber(targetCoach.coachNumber);
        coachButtonRefs.current[targetIdx]?.focus();
      }
    }
  };

  if (isLoading) {
    return <CoachRadarSkeleton />;
  }

  if (errorMessage) {
    return (
      <ErrorState
        title="Unable to load coach radar"
        description={errorMessage}
        errorCode="RADAR_FETCH_ERR"
        {...(onRetry ? { onRetry } : {})}
      />
    );
  }

    if (!snapshot || coaches.length === 0 || !activeCoach) {
      return (
        <EmptyState
          title="No active train composition"
          description="No train composition data is available for the selected station and corridor."
        />
      );
    }

    const activeKindMeta = INFO_KIND_META[activeCoach.informationKind ?? "simulated"];

    return (
                <Card role="region" aria-label="Interactive train coach radar" className="p-4 sm:p-6">
                  {/* Header */}
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-bold text-(--rp-text)">
                          {snapshot.trainCode}
                        </h2>
                        <span className="rounded border border-(--rp-border) bg-(--rp-surface) px-2 py-0.5 font-mono text-xs tabular-nums">
                          {coaches.length}-Coach · PF {snapshot.platform} · ETA {snapshot.etaMinutes}m
                        </span>
                        {snapshot.isDemoData && (
                          <span className="rounded border border-crowd-moderate/40 bg-crowd-moderate/15 px-2 py-0.5 font-mono text-[11px] font-medium text-crowd-moderate">
                            GUEST DEMO DATA
                          </span>
                        )}
                        <FreshnessIndicator updatedAt={activeCoach.updatedAtIso} />
                      </div>
                      <p className="mt-1 text-xs text-(--rp-text-muted)">
                        {snapshot.originCode} → {snapshot.destinationCode} · Next: {snapshot.nextStationCode}
                      </p>
                    </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-2 rounded-lg border border-crowd-low/30 bg-crowd-low/10 px-3 py-1.5 text-xs text-crowd-low">
                          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            Lighter eligible:{" "}
                            <strong className="font-mono">
                              {eligibleBestNumbers.size > 0
                                ? Array.from(eligibleBestNumbers)
                                  .map((n) => `C${n}`)
                                  .join(", ")
                                : "None"}
                            </strong>
                          </span>
                        </div>

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setDrawerOpen(true)}
                          leftIcon={<PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />}
                        >
                          Inspect C{activeCoach.coachNumber}
                        </Button>
                      </div>
                    </div>

                        {/* Category Filter Bar */ }
                        <div className="mb-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter eligible coach category">
                          {CATEGORY_FILTERS.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setCategoryFilter(cat)}
                              aria-pressed={categoryFilter === cat}
                              className={cn(
                                "min-h-8 cursor-pointer rounded-md border px-2.5 text-xs font-semibold transition-colors",
                                categoryFilter === cat
                                  ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                                  : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                              )}
                            >
                              {cat === "all" ? "All Coaches" : COACH_CATEGORY_META[cat].label}
                            </button>
                          ))}
                        </div>

                            {/* Horizontal Scrollable Interactive SVG Train */}
                            <div
                              className="flex gap-2 overflow-x-auto pb-2"
                              role="group"
                              aria-label={`${coaches.length}-coach horizontal train strip`}
                            >
                              {coaches.map((coach, idx) => {
                                const levelMeta = CROWD_LEVEL_META[coach.crowdLevel];
                                const categoryMeta = COACH_CATEGORY_META[coach.category];
                                const LevelIcon = LEVEL_ICONS[coach.crowdLevel];
                                const isSelected = coach.coachNumber === activeCoach.coachNumber;
                                const isBest = eligibleBestNumbers.has(coach.coachNumber);
                                const matchesCategory = categoryFilter === "all" || coach.category === categoryFilter;
                                const kindMeta = INFO_KIND_META[coach.informationKind ?? "simulated"];

                                return (
                                  <button
                                    key={coach.coachNumber}
                                    ref={(el) => {
                                      coachButtonRefs.current[idx] = el;
                                    }}
                                    type="button"
                                    onClick={() => setSelectedCoachNumber(coach.coachNumber)}
                                    onKeyDown={(e) => handleCoachKeyDown(e, idx)}
                                    aria-pressed={isSelected}
                                    aria-label={`Coach ${coach.coachNumber}, ${categoryMeta.label}, ${levelMeta.label}, ${Math.round(coach.confidence * 100)}% confidence, ${coach.reportCount ?? 0} reports, ${kindMeta.label}`}
                                    className={cn(
                                      "flex w-32 shrink-0 cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-[border-color,box-shadow,opacity] duration-200",
                                      isSelected
                                        ? "ring-2 ring-(--rp-accent)"
                                        : isBest
                                          ? "ring-1 ring-crowd-low/70"
                                          : "",
                                      !matchesCategory && "opacity-40",
                                    )}
                                    style={{
                                      borderColor: isSelected ? "var(--rp-accent)" : `${levelMeta.hex}66`,
                                      backgroundColor: `${levelMeta.hex}10`,
                                    }}
                                  >
                                    {/* Top ID + Category + Best */}
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-mono text-xs font-bold text-(--rp-text)">
                                        C{coach.coachNumber}
                                      </span>
                                      <div className="flex items-center gap-1">
                                        {isBest && (
                                          <span className="rounded bg-crowd-low/20 px-1 py-0.5 font-mono text-[9px] font-bold text-crowd-low">
                                            BEST
                                          </span>
                                        )}
                                        <span className="rounded bg-(--rp-bg)/80 px-1 py-0.5 font-mono text-[10px] text-(--rp-text-muted)">
                                          {categoryMeta.shortTag}
                                        </span>
                                      </div>
                                    </div>

                                    {/* SVG Train Car */}
                                    <div className="my-1 text-(--rp-text)">
                                      <CoachCarSvg
                                        isFirst={idx === 0}
                                        isLast={idx === coaches.length - 1}
                                        accentHex={levelMeta.hex}
                                        densityScore={coach.densityScore}
                                      />
                                    </div>

                                    {/* Classification + Confidence */}
                                    <div className="flex items-center justify-between gap-1">
                                      <span
                                        className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold"
                                        style={{ color: levelMeta.hex }}
                                      >
                                        <LevelIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                                        <span>{levelMeta.shortCode}</span>
                                      </span>
                                      <span className="font-mono text-[10px] tabular-nums text-(--rp-text-muted)">
                                        {Math.round(coach.confidence * 100)}%
                                      </span>
                                    </div>

                                    {/* Freshness, Reports & Kind */}
                                    <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-(--rp-border)/60 pt-1.5 font-mono text-[9px] text-(--rp-text-muted)">
                                      <span>{coach.reportCount ?? 0} rpts</span>
                                      <span>{formatRelativeShort(coach.updatedAtIso)}</span>
                                    </div>
                                    <div className="mt-1 flex items-center justify-between gap-1">
                                      <span
                                        className={cn(
                                          "rounded border px-1 py-0.5 font-mono text-[8px] font-semibold",
                                          kindMeta.badgeClass,
                                        )}
                                      >
                                        {kindMeta.label}
                                      </span>
                                      <span className="truncate font-mono text-[8px] text-(--rp-text-subtle)">
                                        {SOURCE_LABELS[coach.source]}
                                      </span>
                                    </div>
                                  </button>
          );
        })}
                          </div>

                          {/* Selected Coach Inspector Bar */}
                          <Panel className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm font-bold text-(--rp-text)">
                                  Coach {activeCoach.coachNumber} ({COACH_CATEGORY_META[activeCoach.category].label})
                                </span>
                                <CrowdBadge level={activeCoach.crowdLevel} />
                                <span
                                  className={cn(
                                    "rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                                    activeKindMeta.badgeClass,
                                  )}
                                >
                                  {activeKindMeta.label}
                                </span>
                              </div>
                              <p className="text-xs text-(--rp-text-muted)">
                                {CROWD_LEVEL_META[activeCoach.crowdLevel].description}
                              </p>
                            </div>

                          <div className="grid grid-cols-3 gap-4 border-t border-(--rp-border) pt-3 font-mono text-xs sm:border-t-0 sm:pt-0">
                            <div>
                              <MonoLabel className="block text-[10px]">DENSITY INDEX</MonoLabel>
                              <span className="text-sm font-bold tabular-nums">
                                {activeCoach.densityScore !== null ? `${activeCoach.densityScore}/100` : "Unknown"}
                              </span>
                            </div>
                            <div>
                              <MonoLabel className="block text-[10px]">CONFIDENCE</MonoLabel>
                              <div className="mt-0.5">
                                <ConfidenceIndicator confidence={activeCoach.confidence} compact />
                              </div>
                            </div>
                            <div>
                              <MonoLabel className="block text-[10px]">RECENT REPORTS</MonoLabel>
                              <span className="text-sm font-bold tabular-nums">
                                {activeCoach.reportCount ?? 0} · {SOURCE_LABELS[activeCoach.source]}
                              </span>
                            </div>
                          </div>
                        </Panel>

                    {/* Mandatory Transparency Disclaimer */}
                    <div className="mt-3 flex items-start gap-2 text-xs text-(--rp-text-muted)">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--rp-accent)" aria-hidden="true" />
                      <p>
                        {snapshot.methodologyNote} Image-based estimates reflect visible doorway/platform passenger
                        density only and never represent complete interior coach occupancy.
                      </p>
                    </div>

                    {/* Coach Detail Drawer */}
                    <Drawer
                      open={drawerOpen}
                      onClose={() => setDrawerOpen(false)}
                      title={`Coach ${activeCoach.coachNumber} · ${COACH_CATEGORY_META[activeCoach.category].label}`}
                      description={`${snapshot.trainCode} · ${snapshot.originCode} → ${snapshot.destinationCode}`}
                      footer={
                        <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
                          Close Inspector
                        </Button>
                      }
                    >
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <CrowdBadge
                            level={activeCoach.crowdLevel}
                            {...(activeCoach.densityScore !== null
                              ? { densityScore: activeCoach.densityScore }
                              : {})}
                          />
                          <span
                            className={cn(
                              "rounded border px-2 py-0.5 font-mono text-[11px] font-semibold",
                              activeKindMeta.badgeClass,
                            )}
                          >
                            {activeKindMeta.label}
                          </span>
                        </div>

                        <Panel className="space-y-2.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-(--rp-text-muted)">Data Source</span>
                            <span className="font-mono font-semibold">{SOURCE_LABELS[activeCoach.source]}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-(--rp-text-muted)">Recent Reports</span>
                            <span className="font-mono font-semibold tabular-nums">
                              {activeCoach.reportCount ?? 0}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-(--rp-text-muted)">Visible Person Est.</span>
                            <span className="font-mono font-semibold tabular-nums">
                              {activeCoach.visiblePersonEstimate !== null
                                ? `~${activeCoach.visiblePersonEstimate}`
                                : "Unknown"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-(--rp-text-muted)">Last Updated</span>
                            <span className="font-mono font-semibold">
                              {new Date(activeCoach.updatedAtIso).toLocaleTimeString()}
                            </span>
                          </div>
                        </Panel>

                        <div>
                          <MonoLabel className="mb-1.5 block">OBSERVATION CONFIDENCE</MonoLabel>
                          <ConfidenceIndicator
                            confidence={activeCoach.confidence}
                            sourceLabel={SOURCE_LABELS[activeCoach.source]}
                          />
                        </div>

                        <Text variant="muted" className="text-xs">
                          {CROWD_LEVEL_META[activeCoach.crowdLevel].description}
                        </Text>
                      </div>
                    </Drawer>
                </Card>
              );
}
