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
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormField, Select } from "@/components/ui/form-controls";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { CoachRadar } from "@/features/coach-radar/coach-radar";
import { getDemoSnapshotByLine } from "@/features/demo/demo-data";
import { cn } from "@/lib/utils";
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
            <Heading as="h1" size="xl">
              Commuter Live Radar
            </Heading>
            <Text variant="muted" className="mt-1">
              Select a Mumbai suburban corridor and station to inspect coach-level crowd status.
            </Text>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => setUseDemoPreview((prev) => !prev)}
            leftIcon={<FlaskConical className="h-4 w-4 text-crowd-moderate" aria-hidden="true" />}
          >
            {useDemoPreview ? "Hide Guest Demo Preview" : "Load Guest Demo Preview"}
          </Button>
        </div>

        {/* Corridor & Station Controls */}
        <Card
          aria-label="Corridor and station selector"
          className="grid gap-4 p-4 sm:grid-cols-2"
        >
          <div>
            <MonoLabel className="mb-2 block">Suburban Line</MonoLabel>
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
                    className={cn(
                      "min-h-10 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors",
                      active
                        ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                        : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                    )}
                  >
                    {line.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          <FormField
            label={`Station (${RAILWAY_LINES[selectedLine].corridor})`}
            htmlFor="station-select"
          >
            <Select
              id="station-select"
              value={activeStation?.code ?? ""}
              onChange={(e) => setSelectedStationCode(e.target.value)}
            >
              {stationsForLine.map((station) => (
                <option key={station.code} value={station.code}>
                  {station.name} ({station.code}) — {station.nameMr}
                </option>
              ))}
            </Select>
          </FormField>
        </Card>

        {/* Honest Live API Status Banner */}
        {!useDemoPreview ? (
          <Card className="p-6">
            <div className="flex items-start gap-3">
              <Radio className="mt-0.5 h-5 w-5 shrink-0 text-(--rp-accent)" aria-hidden="true" />
              <div className="space-y-2">
                <Heading as="h2" size="sm">
                  Live AWS Telemetry Not Yet Connected ({activeStation?.name ?? selectedStationCode})
                </Heading>
                <Text variant="muted">
                  Real-time DynamoDB commuter reports and Amazon Rekognition visible-density
                  pipelines will be connected in the backend integration phase. RailPulse AI never
                  displays simulated data as live railway telemetry.
                </Text>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button size="sm" onClick={() => setUseDemoPreview(true)}>
                    Preview with Guest Demo Data
                  </Button>
                  <Link
                    href="/demo"
                    className="inline-flex min-h-9 items-center rounded-lg border border-(--rp-border) bg-(--rp-surface) px-3 text-xs font-semibold text-(--rp-text) transition-colors hover:border-(--rp-accent)"
                  >
                    Open Dedicated Guest Demo
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        ) : (
          <CoachRadar snapshot={demoSnapshot} />
        )}
      </div>
    </AppShell>
  );
}
