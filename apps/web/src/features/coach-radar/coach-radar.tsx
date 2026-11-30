"use client";

import { useState } from "react";
import { Info, Sparkles } from "lucide-react";
import { COACH_CATEGORY_META, CROWD_LEVEL_META } from "@railpulse/constants";
import type { CoachObservation, TrainRadarSnapshot } from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Card, Panel } from "@/components/ui/card";
import { CoachRadarSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { MonoLabel } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

interface CoachRadarProps {
  snapshot: TrainRadarSnapshot | null;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

export function CoachRadar({
  snapshot,
  isLoading = false,
  errorMessage = null,
  onRetry,
}: CoachRadarProps) {
  const [selectedCoachNumber, setSelectedCoachNumber] = useState<number>(1);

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

  if (!snapshot || snapshot.coaches.length === 0) {
    return (
      <EmptyState
        title="No active train composition"
        description="No train composition data is available for the selected station and corridor."
      />
    );
  }

  const activeCoach: CoachObservation =
    snapshot.coaches.find((c) => c.coachNumber === selectedCoachNumber) ??
    snapshot.coaches[0]!;

  return (
      <Card role="region" aria-label="12-coach train crowd radar" className="p-4 sm:p-6">
        {/* Header */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold text-(--rp-text)">
                  {snapshot.trainCode}
                </h2>
                  <span className="rounded border border-(--rp-border) bg-(--rp-surface) px-2 py-0.5 font-mono text-xs tabular-nums">
                    PF {snapshot.platform} · ETA {snapshot.etaMinutes}m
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

        <div className="flex items-center gap-2 rounded-lg border border-crowd-low/30 bg-crowd-low/10 px-3 py-1.5 text-xs text-crowd-low">
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Comparatively lighter: Coach{" "}
            <strong className="font-mono">
              {snapshot.recommendedCoachNumbers.join(", ")}
            </strong>
          </span>
        </div>
      </div>

      {/* 12-Coach Grid */}
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
                    {snapshot.coaches.map((coach) => {
                      const levelMeta = CROWD_LEVEL_META[coach.crowdLevel];
                      const categoryMeta = COACH_CATEGORY_META[coach.category];
                      const isSelected = coach.coachNumber === activeCoach.coachNumber;
                      const isRecommended = snapshot.recommendedCoachNumbers.includes(coach.coachNumber);

                      return (
                        <button
                          key={coach.coachNumber}
                          type="button"
                          onClick={() => setSelectedCoachNumber(coach.coachNumber)}
                          aria-pressed={isSelected}
                          aria-label={`Coach ${coach.coachNumber}, ${categoryMeta.label}, ${levelMeta.label}`}
                          className={cn(
                            "group flex min-h-22 cursor-pointer flex-col justify-between rounded-lg border p-2.5 text-left transition-[transform,border-color,box-shadow] duration-150",
                            isSelected ? "ring-2 ring-(--rp-accent)" : "hover:-translate-y-0.5",
                          )}
                          style={{
                            borderColor: isSelected ? "var(--rp-accent)" : `${levelMeta.hex}66`,
                            backgroundColor: `${levelMeta.hex}14`,
                          }}
                        >
                          <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-xs font-bold text-(--rp-text)">
                                C{coach.coachNumber}
                              </span>
                                <span className="rounded bg-(--rp-bg)/80 px-1 py-0.5 font-mono text-[10px] text-(--rp-text-muted)">
                                  {categoryMeta.shortTag}
                                </span>
                              </div>

                                <div className="my-1.5 h-1.5 w-full overflow-hidden rounded-full bg-(--rp-bg)/60">
                                  <div
                                    className="h-full rounded-full transition-all duration-300"
                                    style={{
                                      width: `${coach.densityScore ?? 0}%`,
                                      backgroundColor: levelMeta.hex,
                                    }}
                                  />
                                </div>

                                <div className="flex items-center justify-between gap-1">
                                  <span
                                    className="font-mono text-[10px] font-semibold"
                                    style={{ color: levelMeta.hex }}
                                  >
                                    {levelMeta.shortCode}
                                  </span>
                                  {isRecommended && (
                                      <span className="font-mono text-[9px] font-bold text-crowd-low">
                                        BEST
                                      </span>
                )}
                                    </div>
            </button>
                                );
        })}
                              </div>

                              {/* Selected Coach Inspector */}
                                <Panel className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-display text-sm font-bold text-(--rp-text)">
                                          Coach {activeCoach.coachNumber} ({COACH_CATEGORY_META[activeCoach.category].label})
                                        </span>
                                        <CrowdBadge level={activeCoach.crowdLevel} />
                                    </div>
                                      <p className="text-xs text-(--rp-text-muted)">
                                        {CROWD_LEVEL_META[activeCoach.crowdLevel].description}
                                      </p>
                                  </div>

                                    <div className="grid grid-cols-3 gap-4 border-t border-(--rp-border) pt-3 font-mono text-xs sm:border-t-0 sm:pt-0">
                                      <div>
                                          <MonoLabel className="block text-[10px]">DENSITY INDEX</MonoLabel>
                                          <span className="text-sm font-bold tabular-nums">
                                            {activeCoach.densityScore !== null ? `${activeCoach.densityScore}/100` : "N/A"}
                                          </span>
                                      </div>
                                      <div>
                                        <MonoLabel className="block text-[10px]">CONFIDENCE</MonoLabel>
                                        <div className="mt-0.5">
                                          <ConfidenceIndicator confidence={activeCoach.confidence} compact />
                                        </div>
                                      </div>
                                      <div>
                                          <MonoLabel className="block text-[10px]">VISIBLE EST.</MonoLabel>
                                          <span className="text-sm font-bold tabular-nums">
                                            {activeCoach.visiblePersonEstimate !== null
                                              ? `~${activeCoach.visiblePersonEstimate}`
                                              : "N/A"}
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
                              </Card>
                              );
}
