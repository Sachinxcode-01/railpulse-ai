"use client";

import { useState } from "react";
import { Camera, Eye, ShieldCheck } from "lucide-react";
import {
  COACH_CATEGORY_META,
  getCoachConfiguration,
  type CrowdLevel,
} from "@railpulse/constants";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { Card, Panel } from "@/components/ui/card";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

interface ScannerScenario {
  id: string;
  label: string;
  coachTag: string;
  crowdLevel: CrowdLevel;
  densityScore: number;
  visiblePersons: number;
  confidence: number;
  note: string;
  boxes: readonly { x: number; y: number; w: number; h: number }[];
}

const WR_12_COACHES = getCoachConfiguration("WR", 12).coaches;

function formatCoachTag(coachNumber: number): string {
  const slot = WR_12_COACHES.find((c) => c.coachNumber === coachNumber);
  const categoryLabel = slot ? COACH_CATEGORY_META[slot.category].label : "General";
  return `Coach ${coachNumber} · ${categoryLabel}`;
}

const SCENARIOS: readonly ScannerScenario[] = [
  {
    id: "clear",
    label: "Clear Doorway",
    coachTag: formatCoachTag(11),
    crowdLevel: "low",
    densityScore: 22,
    visiblePersons: 5,
    confidence: 0.91,
    note: "Unobstructed visible doorway entrance; smooth platform-edge clearance.",
    boxes: [
      { x: 18, y: 34, w: 12, h: 42 },
      { x: 46, y: 38, w: 11, h: 38 },
      { x: 70, y: 36, w: 12, h: 40 },
    ],
  },
  {
    id: "moderate",
    label: "Moderate Queue",
    coachTag: formatCoachTag(7),
    crowdLevel: "moderate",
    densityScore: 54,
    visiblePersons: 13,
    confidence: 0.84,
    note: "Steady boarding flow along platform edge with partial doorway clearance.",
    boxes: [
      { x: 12, y: 32, w: 11, h: 44 },
      { x: 26, y: 35, w: 11, h: 41 },
      { x: 41, y: 30, w: 12, h: 46 },
      { x: 56, y: 34, w: 11, h: 42 },
      { x: 72, y: 36, w: 12, h: 40 },
    ],
  },
  {
    id: "dense",
    label: "Dense Boarding",
    coachTag: "Coach 2 · General",
    crowdLevel: "severe",
    densityScore: 89,
    visiblePersons: 25,
    confidence: 0.87,
    note: "High doorway cluster near foot-over-bridge; consider adjacent lighter coaches.",
    boxes: [
      { x: 8, y: 28, w: 11, h: 48 },
      { x: 20, y: 31, w: 11, h: 45 },
      { x: 32, y: 26, w: 12, h: 50 },
      { x: 45, y: 30, w: 11, h: 46 },
      { x: 57, y: 28, w: 12, h: 48 },
      { x: 70, y: 32, w: 11, h: 44 },
      { x: 82, y: 30, w: 11, h: 46 },
    ],
  },
];

export function ScannerDemoSection() {
  const [selectedId, setSelectedId] = useState<string>("clear");
  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0]!;

  return (
    <Card className="p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-crowd-moderate/40 bg-crowd-moderate/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-moderate">
              SIMULATED DEMO PREVIEW
            </span>
            <MonoLabel>AMAZON REKOGNITION DOORWAY MODEL</MonoLabel>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-(--rp-text)">
            AI Crowd Scanner Demonstration
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Scanner demo scenarios">
          {SCENARIOS.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                aria-pressed={active}
                className={cn(
                  "min-h-9 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors",
                  active
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Schematic Doorway Frame */}
        <div className="relative overflow-hidden rounded-xl border border-(--rp-border) bg-midnight p-4 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between text-[11px] font-mono text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-electric-cyan" aria-hidden="true" />
              <span>DOORWAY FRAME · {scenario.coachTag}</span>
            </span>
            <span className="text-crowd-low">NO FACE DETECTION</span>
          </div>

          <div
            className="relative h-52 w-full overflow-hidden rounded-lg border border-white/10 bg-deep-navy rp-grid-bg"
            role="img"
            aria-label={`Simulated doorway detection frame showing ${scenario.visiblePersons} anonymous passenger bounding boxes`}
          >
            {/* Doorway outline */}
            <div className="absolute inset-x-10 bottom-0 top-4 rounded-t-lg border-2 border-dashed border-white/15" />

            {/* Anonymous bounding boxes */}
            {scenario.boxes.map((box, idx) => (
              <div
                key={idx}
                className="absolute rounded border-2 border-electric-cyan/80 bg-electric-cyan/10 transition-all duration-300"
                style={{
                  left: `${box.x}%`,
                  top: `${box.y}%`,
                  width: `${box.w}%`,
                  height: `${box.h}%`,
                }}
              >
                <span className="block bg-electric-cyan/85 px-1 font-mono text-[9px] font-bold text-midnight">
                  P{idx + 1}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Telemetry Output */}
        <div className="flex flex-col justify-between gap-4 lg:col-span-5">
          <Panel className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <MonoLabel>VISIBLE DOORWAY ESTIMATE</MonoLabel>
              <CrowdBadge level={scenario.crowdLevel} densityScore={scenario.densityScore} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <MonoLabel className="block text-[10px]">VISIBLE PASSENGERS</MonoLabel>
                <MonoLabel variant="kpi" className="text-xl">
                  ~{scenario.visiblePersons}
                </MonoLabel>
              </div>
              <div>
                <MonoLabel className="block text-[10px]">DENSITY INDEX</MonoLabel>
                <MonoLabel variant="kpi" className="text-xl">
                  {scenario.densityScore}/100
                </MonoLabel>
              </div>
            </div>

            <div>
              <MonoLabel className="mb-1 block text-[10px]">MODEL CONFIDENCE</MonoLabel>
              <ConfidenceIndicator
                confidence={scenario.confidence}
                sourceLabel="Visible doorway only"
              />
            </div>

            <Text variant="muted" className="text-xs">
              {scenario.note}
            </Text>
          </Panel>

          <div className="flex items-start gap-2.5 rounded-xl border border-crowd-low/30 bg-crowd-low/10 p-3.5 text-xs text-(--rp-text-muted)">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-crowd-low" aria-hidden="true" />
            <p>
              <strong className="text-(--rp-text)">Scope &amp; Privacy:</strong> Counts reflect
              visible doorway/platform passengers only—never full interior occupancy. Uploaded
              frames are private and deleted immediately after scoring.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-xs text-(--rp-text-subtle)">
        <Eye className="h-3.5 w-3.5 text-(--rp-accent)" aria-hidden="true" />
        <span>
          Illustrative demonstration dataset. Live Rekognition scanning connects in the backend
          integration phase.
        </span>
      </div>
    </Card>
  );
}
