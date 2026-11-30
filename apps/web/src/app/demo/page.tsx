"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { RAILWAY_LINES, type RailwayLineId } from "@railpulse/constants";
import { AppShell } from "@/components/navigation/app-shell";
import { CoachRadar } from "@/features/coach-radar/coach-radar";
import { getDemoSnapshotByLine } from "@/features/demo/demo-data";

const LINE_IDS: readonly RailwayLineId[] = ["WR", "CR", "HR", "TH"];

export default function GuestDemoPage() {
  const [line, setLine] = useState<RailwayLineId>("WR");
  const snapshot = getDemoSnapshotByLine(line) ?? null;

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
              <h1 className="font-display text-lg font-bold text-crowd-moderate">
                Guest Demonstration Environment
              </h1>
                <p className="mt-1 text-xs text-(--rp-text-muted)">
                  This sandbox uses isolated simulated train compositions for UI and workflow evaluation.
                  Demo records are never mixed with genuine commuter reports.
                </p>
              </div>
          </div>

          {/* Corridor Switcher */}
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
                  className={`min-h-10 cursor-pointer rounded-lg border px-4 text-xs font-semibold transition-colors ${active
                        ? "border-electric-cyan bg-electric-cyan/15 text-electric-cyan"
                        : "border-(--rp-border) bg-(--rp-bg-elevated) text-(--rp-text-muted) hover:text-(--rp-text)"
                    }`}
                >
                  {meta.name}
                </button>
              );
            })}
          </div>

          <CoachRadar snapshot={snapshot} />
        </div>
    </AppShell>
  );
}
