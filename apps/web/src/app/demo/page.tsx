"use client";

import { useMemo, useState } from "react";
import { FlaskConical } from "lucide-react";
import {
  RAILWAY_LINES,
  getCoachConfiguration,
  scoreToCrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import type { RakeLength, TrainRadarSnapshot } from "@railpulse/contracts";
import { AppShell } from "@/components/navigation/app-shell";
import { Heading, Text } from "@/components/ui/typography";
import { CoachRadar } from "@/features/coach-radar/coach-radar";
import { getDemoSnapshotByLine } from "@/features/demo/demo-data";
import { cn } from "@/lib/utils";

const LINE_IDS: readonly RailwayLineId[] = ["WR", "CR", "HR", "TH"];
const RAKE_LENGTHS: readonly RakeLength[] = [9, 12, 15];

export default function GuestDemoPage() {
  const [line, setLine] = useState<RailwayLineId>("WR");
  const [rakeLength, setRakeLength] = useState<RakeLength>(12);

  const snapshot: TrainRadarSnapshot | null = useMemo(() => {
    const base = getDemoSnapshotByLine(line);
    if (!base) return null;
    if (rakeLength === 12) return base;

    const config = getCoachConfiguration(line, rakeLength);
    const sampleScores = [42, 78, 55, 88, 61, 84, 72, 24, 52, 48, 28, 34, 65, 44, 30];
    const coaches = config.coaches.map((slot, idx) => {
      const score = sampleScores[idx % sampleScores.length] ?? 45;
      return {
        coachNumber: slot.coachNumber,
        category: slot.category,
        crowdLevel: scoreToCrowdLevel(score),
        densityScore: score,
        confidence: 0.84,
        visiblePersonEstimate: Math.round(score * 0.42),
        source: "demo_simulation" as const,
        informationKind: "simulated" as const,
        reportCount: (idx % 4) + 1,
        updatedAtIso: base.coaches[0]?.updatedAtIso ?? new Date().toISOString(),
      };
    });

    return {
      ...base,
      coaches,
      recommendedCoachNumbers: [...coaches]
        .sort((a, b) => (a.densityScore ?? 100) - (b.densityScore ?? 100))
        .slice(0, 3)
        .map((c) => c.coachNumber),
    };
  }, [line, rakeLength]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Isolated Guest Demo Banner */}
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-crowd-moderate/40 bg-crowd-moderate/10 p-4"
        >
          <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-crowd-moderate" aria-hidden="true" />
          <div>
            <Heading as="h1" size="md" className="text-crowd-moderate">
              Guest Demonstration Environment
            </Heading>
            <Text variant="caption" className="mt-1">
              This sandbox uses isolated simulated train compositions for UI and workflow evaluation.
              Demo records are never mixed with genuine commuter reports.
            </Text>
          </div>
        </div>

              {/* Corridor & Rake Length Switchers */ }
              < div className = "flex flex-wrap items-center justify-between gap-3" >
          <div className="flex flex-wrap gap-2" role="group" aria-label="Demo corridor selection">
            {LINE_IDS.map((id) => {
              const meta = RAILWAY_LINES[id];
              const active = line === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLine(id)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-10 cursor-pointer rounded-lg border px-4 text-xs font-semibold transition-colors",
                    active
                      ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                      : "border-(--rp-border) bg-(--rp-bg-elevated) text-(--rp-text-muted) hover:text-(--rp-text)",
                  )}
                >
                  {meta.name}
                </button>
              );
            })}
          </div>

          <div className="flex gap-1.5" role="group" aria-label="Demo rake length">
            {RAKE_LENGTHS.map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setRakeLength(len)}
                aria-pressed={rakeLength === len}
                className={cn(
                  "min-h-9 cursor-pointer rounded-lg border px-3 font-mono text-xs font-semibold transition-colors",
                  rakeLength === len
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-bg-elevated) text-(--rp-text-muted)",
                )}
              >
                {len}-Coach
              </button>
            ))}
        </div>
      </div>

      <CoachRadar snapshot={snapshot} />
    </div>
    </AppShell >
  );
}
