"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, FlaskConical } from "lucide-react";
import { RAILWAY_LINES, type RailwayLineId } from "@railpulse/constants";
import { CoachRadar } from "@/features/coach-radar/coach-radar";
import { getDemoSnapshotByLine } from "@/features/demo/demo-data";
import { cn } from "@/lib/utils";

const LINE_IDS: readonly RailwayLineId[] = ["WR", "CR", "HR", "TH"];

export function RadarDemoSection() {
  const [line, setLine] = useState<RailwayLineId>("WR");
  const snapshot = getDemoSnapshotByLine(line) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Interactive radar corridor">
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
                  "min-h-10 cursor-pointer rounded-lg border px-3.5 text-xs font-semibold transition-colors",
                  active
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                )}
              >
                {meta.shortName} ({meta.id})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-crowd-moderate/40 bg-crowd-moderate/12 px-3 py-1 font-mono text-[11px] font-semibold text-crowd-moderate">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GUEST DEMONSTRATION DATASET</span>
          </span>
          <Link
            href="/demo"
            className="inline-flex items-center gap-1 text-xs font-semibold text-(--rp-accent) hover:underline"
          >
            <span>Full Sandbox</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <CoachRadar snapshot={snapshot} />
    </div>
  );
}
