"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FlaskConical, Radio } from "lucide-react";
import {
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type RailwayLineId,
} from "@railpulse/constants";
import { AppShell } from "@/components/navigation/app-shell";
import { CoachRadar } from "@/features/coach-radar/coach-radar";
import { getDemoSnapshotByLine } from "@/features/demo/demo-data";
import { useUiStore } from "@/stores/ui-store";

const LINE_IDS: readonly RailwayLineId[] = ["WR", "CR", "HR", "TH"];

export default function DashboardPage() {
  const selectedLine = useUiStore((s) => s.selectedLine);
  const setSelectedLine = useUiStore((s) => s.setSelectedLine);
  const selectedStationCode = useUiStore((s) => s.selectedStationCode);
  const setSelectedStationCode = useUiStore((s) => s.setSelectedStationCode);

  const [useDemoPreview, setUseDemoPreview] = useState(false);

  const stationsForLine = useMemo(
    () => MUMBAI_STATIONS.filter((s) => s.lines.includes(selectedLine)),
    [selectedLine],
  );

  const activeStation =
    stationsForLine.find((s) => s.code === selectedStationCode) ?? stationsForLine[0];

  const demoSnapshot = useMemo(
    () => (useDemoPreview ? getDemoSnapshotByLine(selectedLine) ?? null : null),
    [selectedLine, useDemoPreview],
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight">
              Commuter Live Radar
            </h1>
            <p className="mt-1 text-sm text-[var(--rp-text-muted)]">
              Select a Mumbai suburban corridor and station to inspect coach-level crowd status.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setUseDemoPreview((prev) => !prev)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] px-3.5 text-xs font-semibold transition-colors hover:border-[#22D3EE]"
          >
            <FlaskConical className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            <span>{useDemoPreview ? "Hide Guest Demo Preview" : "Load Guest Demo Preview"}</span>
          </button>
        </div>

        {/* Corridor & Station Controls */}
        <section
          aria-label="Corridor and station selector"
          className="grid gap-4 rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-4 sm:grid-cols-2"
        >
          <div>
            <span className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--rp-text-muted)]">
              Suburban Line
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LINE_IDS.map((lineId) => {
                const line = RAILWAY_LINES[lineId];
                const active = selectedLine === lineId;
                return (
                  <button
                    key={lineId}
                    type="button"
                    onClick={() => setSelectedLine(lineId)}
                    aria-pressed={active}
                    className={`min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]"
                        : "border-[var(--rp-border)] bg-[var(--rp-surface)] text-[var(--rp-text-muted)] hover:text-[var(--rp-text)]"
                    }`}
                  >
                    {line.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="station-select"
              className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--rp-text-muted)]"
            >
              Station ({RAILWAY_LINES[selectedLine].corridor})
            </label>
            <select
              id="station-select"
              value={activeStation?.code ?? ""}
              onChange={(e) => setSelectedStationCode(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] px-3 text-sm text-[var(--rp-text)]"
            >
              {stationsForLine.map((station) => (
                <option key={station.code} value={station.code}>
                  {station.name} ({station.code}) — {station.nameMr}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Honest Live API Status Banner */}
        {!useDemoPreview ? (
          <div className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-6">
            <div className="flex items-start gap-3">
              <Radio className="mt-0.5 h-5 w-5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
              <div className="space-y-2">
                <h2 className="font-[family-name:var(--font-display)] text-base font-bold">
                  Live AWS Telemetry Not Yet Connected ({activeStation?.name ?? selectedStationCode})
                </h2>
                <p className="text-sm text-[var(--rp-text-muted)]">
                  Real-time DynamoDB commuter reports and Amazon Rekognition visible-density
                  pipelines will be connected in the backend integration phase. RailPulse AI never
                  displays simulated data as live railway telemetry.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setUseDemoPreview(true)}
                    className="min-h-10 cursor-pointer rounded-lg bg-[#22D3EE] px-4 text-xs font-semibold text-[#070B14] hover:opacity-90"
                  >
                    Preview with Guest Demo Data
                  </button>
                  <Link
                    href="/demo"
                    className="inline-flex min-h-10 items-center rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] px-4 text-xs font-semibold hover:border-[#22D3EE]"
                  >
                    Open Dedicated Guest Demo
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <CoachRadar snapshot={demoSnapshot} />
        )}
      </div>
    </AppShell>
  );
}
