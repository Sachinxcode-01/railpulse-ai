"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { COACH_CATEGORY_META, CROWD_LEVEL_META } from "@railpulse/constants";
import { DEMO_TRAIN_SNAPSHOTS } from "@/features/demo/demo-data";
import { Card } from "@/components/ui/card";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

const FOB_ZONES = new Set([3, 8]);

export function PlatformHeatmapPreview() {
  const snapshot = DEMO_TRAIN_SNAPSHOTS[0]!;
  const [hoveredCoach, setHoveredCoach] = useState<number>(8);

  const active =
    snapshot.coaches.find((c) => c.coachNumber === hoveredCoach) ?? snapshot.coaches[0]!;
  const activeMeta = CROWD_LEVEL_META[active.crowdLevel];

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-crowd-moderate/40 bg-crowd-moderate/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-moderate">
              DEMONSTRATION DATASET
            </span>
            <MonoLabel>PLATFORM ALIGNMENT · {snapshot.trainCode}</MonoLabel>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-(--rp-text)">
            Platform Heatmap Preview (Zones 01–12)
          </h3>
        </div>
        <Text variant="caption">
          Foot-over-bridge clusters at Zones 3 &amp; 8 often shift boarding pressure.
        </Text>
      </div>

      {/* 12-Zone Platform Strip */}
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
        {snapshot.coaches.map((coach) => {
          const meta = CROWD_LEVEL_META[coach.crowdLevel];
          const category = COACH_CATEGORY_META[coach.category];
          const isSelected = coach.coachNumber === active.coachNumber;
          const hasFob = FOB_ZONES.has(coach.coachNumber);

          return (
            <button
              key={coach.coachNumber}
              type="button"
              onClick={() => setHoveredCoach(coach.coachNumber)}
              onMouseEnter={() => setHoveredCoach(coach.coachNumber)}
              aria-pressed={isSelected}
              className={cn(
                "flex min-h-24 cursor-pointer flex-col justify-between rounded-lg border p-2 text-left transition-all",
                isSelected ? "ring-2 ring-(--rp-accent)" : "hover:-translate-y-0.5",
              )}
              style={{
                borderColor: `${meta.hex}66`,
                background: `linear-gradient(180deg, ${meta.hex}2A 0%, ${meta.hex}0D 100%)`,
              }}
            >
              <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                <span className="font-bold text-(--rp-text)">Z{coach.coachNumber}</span>
                <span className="text-(--rp-text-muted)">{category.shortTag}</span>
              </div>

              <div className="my-1 font-mono text-xs font-bold tabular-nums" style={{ color: meta.hex }}>
                {coach.densityScore ?? "--"}%
              </div>

              <div className="flex items-center justify-between font-mono text-[9px]">
                <span style={{ color: meta.hex }}>{meta.shortCode}</span>
                {hasFob && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-(--rp-bg)/80 px-1 py-0.5 text-(--rp-text-muted)">
                    FOB
                    <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-(--rp-border) bg-(--rp-surface) px-4 py-2.5 text-xs">
        <span>
          <strong className="font-display text-(--rp-text)">
            Zone {active.coachNumber} · {COACH_CATEGORY_META[active.category].label}:
          </strong>{" "}
          <span className="text-(--rp-text-muted)">{activeMeta.description}</span>
        </span>
        <span className="font-mono font-semibold" style={{ color: activeMeta.hex }}>
          {activeMeta.label}
        </span>
      </div>
    </Card>
  );
}
