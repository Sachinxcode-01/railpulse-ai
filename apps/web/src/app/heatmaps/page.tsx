"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FlaskConical, MapPin, MessageSquarePlus } from "lucide-react";
import {
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type CrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import type { RakeLength } from "@railpulse/contracts";
import { AppShell } from "@/components/navigation/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Select } from "@/components/ui/form-controls";
import { CoachRadarSkeleton, Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { PlatformSchematicHeatmap } from "@/features/heatmaps/platform-schematic-heatmap";
import { usePlatformHeatmapQuery } from "@/hooks/use-platform-heatmap";
import { cn } from "@/lib/utils";
import type { HeatmapDemoPreset } from "@/services/heatmap-api";
import { useUiStore } from "@/stores/ui-store";

const StationCrowdMap = dynamic(
  () => import("@/features/heatmaps/station-crowd-map"),
  {
    ssr: false,
    loading: () => <Skeleton className="h-72 w-full rounded-xl sm:h-88" />,
  },
);

const ZONE_COUNTS: readonly RakeLength[] = [9, 12, 15];

export default function HeatmapsPage() {
  const selectedLine = useUiStore((s) => s.selectedLine);
  const setSelectedLine = useUiStore((s) => s.setSelectedLine);
  const selectedStationCode = useUiStore((s) => s.selectedStationCode);
  const setSelectedStationCode = useUiStore((s) => s.setSelectedStationCode);
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const setUseDemoAdapter = useUiStore((s) => s.setUseDemoAdapter);

  const [zoneCount, setZoneCount] = useState<RakeLength>(12);
  const [demoPreset, setDemoPreset] = useState<HeatmapDemoPreset>("full_demo");

  const stationsForLine = useMemo(
    () => MUMBAI_STATIONS.filter((s) => s.lines.includes(selectedLine)),
    [selectedLine],
  );
  const activeStation =
    stationsForLine.find((s) => s.code === selectedStationCode) ?? stationsForLine[0]!;

  const { data, isLoading, isError, error, refetch } = usePlatformHeatmapQuery({
    line: selectedLine,
    stationCode: activeStation.code,
    zoneCount,
    demoPreset,
  });

  const stationCrowdMap = useMemo(() => {
    const map: Record<string, CrowdLevel> = {};
    for (const st of MUMBAI_STATIONS) {
      map[st.code] = "unknown";
    }
    if (data && data.stationWideReliability === "multi_zone") {
      const observed = data.zones.filter((z) => z.densityScore !== null);
      if (observed.length > 0) {
        const avg =
          observed.reduce((acc, z) => acc + (z.densityScore ?? 0), 0) / observed.length;
        map[activeStation.code] =
          avg <= 30 ? "low" : avg <= 60 ? "moderate" : avg <= 82 ? "high" : "severe";
      }
    }
    return map;
  }, [data, activeStation.code]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Heading as="h1" size="xl">
              Interactive Platform Heatmaps
            </Heading>
            <Text variant="muted" className="mt-1">
              Geographic station crowd map and schematic platform-zone heatmap connected to the
              crowd reporting backend.
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/report"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-(--rp-border) bg-(--rp-surface) px-3 text-xs font-semibold text-(--rp-text) hover:border-(--rp-accent)"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-(--rp-accent)" aria-hidden="true" />
              <span>Report Zone</span>
            </Link>
            <Button
              variant={useDemoAdapter ? "primary" : "secondary"}
              size="sm"
              onClick={() => setUseDemoAdapter(!useDemoAdapter)}
              leftIcon={<FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {useDemoAdapter ? "Demo Adapter: ON" : "Load Demo Adapter"}
            </Button>
          </div>
        </div>

        {/* Controls */}
        <Card className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="Railway Line" htmlFor="hm-line">
            <Select
              id="hm-line"
              value={selectedLine}
              onChange={(e) => setSelectedLine(e.target.value as RailwayLineId)}
            >
              {(["WR", "CR", "HR", "TH"] as const).map((id) => (
                <option key={id} value={id}>
                  {RAILWAY_LINES[id].name} ({id})
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="Station" htmlFor="hm-station">
            <Select
              id="hm-station"
              value={activeStation.code}
              onChange={(e) => setSelectedStationCode(e.target.value)}
            >
              {stationsForLine.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code}) — {s.nameMr}
                </option>
              ))}
            </Select>
          </FormField>

          <div>
            <MonoLabel className="mb-2 block">Platform Zone Count</MonoLabel>
            <div className="grid grid-cols-3 gap-1.5">
              {ZONE_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setZoneCount(count)}
                  aria-pressed={zoneCount === count}
                  className={cn(
                    "min-h-10 cursor-pointer rounded-lg border px-2 font-mono text-xs font-semibold",
                    zoneCount === count
                      ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                      : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                  )}
                >
                  {count} Zones
                </button>
              ))}
            </div>
          </div>

          <div>
            <MonoLabel className="mb-2 block">Demo Coverage Preset</MonoLabel>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={!useDemoAdapter}
                onClick={() => setDemoPreset("full_demo")}
                aria-pressed={demoPreset === "full_demo"}
                className={cn(
                  "min-h-10 cursor-pointer rounded-lg border px-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45",
                  demoPreset === "full_demo" && useDemoAdapter
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                )}
              >
                Multi-Zone
              </button>
              <button
                type="button"
                disabled={!useDemoAdapter}
                onClick={() => setDemoPreset("single_zone_demo")}
                aria-pressed={demoPreset === "single_zone_demo"}
                className={cn(
                  "min-h-10 cursor-pointer rounded-lg border px-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45",
                  demoPreset === "single_zone_demo" && useDemoAdapter
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                )}
              >
                1-Zone Only
              </button>
            </div>
          </div>
        </Card>

        {/* Visualization 1: Geographic Station Crowd Map */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>1. Geographic Station Crowd Map</CardTitle>
                <CardDescription>
                  Reference OpenStreetMap coordinates. Stations without multi-zone coverage remain
                  Unknown (#64748B).
                </CardDescription>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-xs text-(--rp-accent)">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {activeStation.name} ({activeStation.code})
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <StationCrowdMap
              selectedLine={selectedLine}
              selectedStationCode={activeStation.code}
              stationCrowdMap={stationCrowdMap}
              onSelectStation={setSelectedStationCode}
            />
          </CardContent>
        </Card>

        {/* Visualization 2: Platform-Zone Schematic Heatmap */}
        {isLoading && <CoachRadarSkeleton />}
        {isError && (
          <ErrorState
            title="Unable to load platform heatmap"
            description={error instanceof Error ? error.message : "Failed to load heatmap."}
            errorCode="HEATMAP_ERR"
            onRetry={() => void refetch()}
          />
        )}
        {!isLoading && !isError && data && <PlatformSchematicHeatmap heatmap={data} />}
      </div>
    </AppShell>
  );
}
