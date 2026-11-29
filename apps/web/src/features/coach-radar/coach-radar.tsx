"use client";

import { useState } from "react";
import { Info, Sparkles } from "lucide-react";
import { COACH_CATEGORY_META, CROWD_LEVEL_META } from "@railpulse/constants";
import type { CoachObservation, TrainRadarSnapshot } from "@railpulse/contracts";
import { CrowdBadge } from "@/components/shared/crowd-badge";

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
    return (
      <div
        aria-busy="true"
        className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-6"
      >
        <div className="mb-4 h-5 w-48 animate-pulse rounded bg-[var(--rp-surface)]" />
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-lg bg-[var(--rp-surface)]"
            />
          ))}
        </div>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-6 text-sm"
      >
        <p className="font-semibold text-[#EF4444]">Unable to load coach radar</p>
        <p className="mt-1 text-[var(--rp-text-muted)]">{errorMessage}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 min-h-10 cursor-pointer rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] px-4 text-xs font-medium text-[var(--rp-text)] hover:border-[var(--rp-accent)]"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!snapshot || snapshot.coaches.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-6 text-center text-sm text-[var(--rp-text-muted)]">
        No train composition data available for the selected station and corridor.
      </div>
    );
  }

  const activeCoach: CoachObservation =
    snapshot.coaches.find((c) => c.coachNumber === selectedCoachNumber) ??
    snapshot.coaches[0]!;

  return (
    <section
      aria-label="12-coach train crowd radar"
      className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-4 sm:p-6"
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">
              {snapshot.trainCode}
            </h2>
            <span className="rounded border border-[var(--rp-border)] bg-[var(--rp-surface)] px-2 py-0.5 font-mono text-xs">
              PF {snapshot.platform} · ETA {snapshot.etaMinutes}m
            </span>
            {snapshot.isDemoData && (
              <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#F59E0B]">
                GUEST DEMO DATA
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-[var(--rp-text-muted)]">
            {snapshot.originCode} → {snapshot.destinationCode} · Next: {snapshot.nextStationCode}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1.5 text-xs text-[#10B981]">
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
              className={`group flex min-h-22 cursor-pointer flex-col justify-between rounded-lg border p-2.5 text-left transition-all ${
                isSelected
                  ? "ring-2 ring-[#22D3EE]"
                  : "hover:-translate-y-0.5"
              }`}
              style={{
                borderColor: isSelected ? "#22D3EE" : `${levelMeta.hex}66`,
                backgroundColor: `${levelMeta.hex}14`,
              }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-xs font-bold text-[var(--rp-text)]">
                  C{coach.coachNumber}
                </span>
                <span className="rounded bg-[var(--rp-bg)]/80 px-1 py-0.5 font-mono text-[10px] text-[var(--rp-text-muted)]">
                  {categoryMeta.shortTag}
                </span>
              </div>

              <div className="my-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--rp-bg)]/60">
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
                  <span className="font-mono text-[9px] font-bold text-[#10B981]">
                    BEST
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Coach Inspector */}
      <div className="mt-4 flex flex-col justify-between gap-4 rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-[family-name:var(--font-display)] text-sm font-bold">
              Coach {activeCoach.coachNumber} ({COACH_CATEGORY_META[activeCoach.category].label})
            </span>
            <CrowdBadge level={activeCoach.crowdLevel} />
          </div>
          <p className="text-xs text-[var(--rp-text-muted)]">
            {CROWD_LEVEL_META[activeCoach.crowdLevel].description}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-[var(--rp-border)] pt-3 font-mono text-xs sm:border-t-0 sm:pt-0">
          <div>
            <span className="block text-[10px] text-[var(--rp-text-muted)]">DENSITY INDEX</span>
            <span className="text-sm font-bold">
              {activeCoach.densityScore !== null ? `${activeCoach.densityScore}/100` : "N/A"}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--rp-text-muted)]">CONFIDENCE</span>
            <span className="text-sm font-bold">{Math.round(activeCoach.confidence * 100)}%</span>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--rp-text-muted)]">VISIBLE EST.</span>
            <span className="text-sm font-bold">
              {activeCoach.visiblePersonEstimate !== null
                ? `~${activeCoach.visiblePersonEstimate}`
                : "N/A"}
            </span>
          </div>
        </div>
      </div>

      {/* Mandatory Transparency Disclaimer */}
      <div className="mt-3 flex items-start gap-2 text-xs text-[var(--rp-text-muted)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
        <p>
          {snapshot.methodologyNote} Image-based estimates reflect visible doorway/platform passenger
          density only and never represent complete interior coach occupancy.
        </p>
      </div>
    </section>
  );
}
