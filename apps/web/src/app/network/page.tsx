"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import {
  Accessibility,
  ArrowUpRight,
  Compass,
  FlaskConical,
  MapPin,
  Search,
  TrainFront,
} from "lucide-react";
import {
  COACH_CATEGORY_META,
  CORRIDOR_ROUTES,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  getCoachConfiguration,
  getIllustrativeDepartures,
  getPlatformZones,
  type CoachCategory,
  type RailwayLineId,
} from "@railpulse/constants";
import type { Direction, RakeLength } from "@railpulse/contracts";
import { AppShell } from "@/components/navigation/app-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { Input } from "@/components/ui/form-controls";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/states";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

const MumbaiRouteMap = dynamic(
  () => import("@/features/network/mumbai-route-map"),
  {
    ssr: false,
    loading: () => <Skeleton className="h-80 w-full rounded-xl sm:h-96" />,
  },
);

const LINE_FILTERS: readonly (RailwayLineId | "ALL")[] = ["ALL", "WR", "CR", "HR", "TH"];
const RAKE_LENGTHS: readonly RakeLength[] = [9, 12, 15];
const CATEGORY_FILTERS: readonly (CoachCategory | "all")[] = [
  "all",
  "general",
  "first_class",
  "ladies",
  "divyangjan",
  "luggage",
];

export default function NetworkIntelligencePage() {
  const [lineFilter, setLineFilter] = useState<RailwayLineId | "ALL">("WR");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStationCode, setSelectedStationCode] = useState("DR");
  const [direction, setDirection] = useState<Direction>("DOWN");
  const [rakeLength, setRakeLength] = useState<RakeLength>(12);
  const [categoryFilter, setCategoryFilter] = useState<CoachCategory | "all">("all");

  const activeLine: RailwayLineId = lineFilter === "ALL" ? "WR" : lineFilter;

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MUMBAI_STATIONS.filter((s) => {
      if (lineFilter !== "ALL" && !s.lines.includes(lineFilter)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.nameMr.includes(searchQuery.trim())
      );
    });
  }, [lineFilter, searchQuery]);

  const activeStation =
    MUMBAI_STATIONS.find((s) => s.code === selectedStationCode) ??
    filteredStations[0] ??
    MUMBAI_STATIONS[2]!;

  const activeRoute = useMemo(
    () =>
      CORRIDOR_ROUTES.find((r) => r.line === activeLine && r.direction === direction) ??
      CORRIDOR_ROUTES[0]!,
    [activeLine, direction],
  );

  const coachConfig = useMemo(
    () => getCoachConfiguration(activeLine, rakeLength),
    [activeLine, rakeLength],
  );

  const platformZones = useMemo(() => getPlatformZones(rakeLength), [rakeLength]);

  const illustrativeDepartures = useMemo(
    () => getIllustrativeDepartures(activeLine, activeStation.code, direction),
    [activeLine, activeStation.code, direction],
  );

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Heading as="h1" size="xl">
                Railway Network Intelligence
              </Heading>
              <span className="rounded-full border border-(--rp-accent)/40 bg-(--rp-accent-soft) px-2.5 py-0.5 font-mono text-[10px] font-semibold text-(--rp-accent)">
                WR PRIMARY CORRIDOR + CR / HR / TH
              </span>
            </div>
            <Text variant="muted" className="mt-1">
              Explore GeoJSON corridors, searchable Mumbai stations, coach layouts (9/12/15), and
              category eligibility.
            </Text>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-crowd-moderate/40 bg-crowd-moderate/12 px-3 py-1 font-mono text-[11px] font-semibold text-crowd-moderate">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SCHEDULES &amp; LAYOUTS ARE ILLUSTRATIVE</span>
          </span>
        </div>

        {/* Map + Station Search */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>Interactive GeoJSON Route Map</CardTitle>
                  <CardDescription>
                    Click any station marker to inspect metadata. OpenStreetMap reference topology.
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Map corridor filter">
                  {LINE_FILTERS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setLineFilter(id)}
                      aria-pressed={lineFilter === id}
                      className={cn(
                        "min-h-8 cursor-pointer rounded-md border px-2.5 font-mono text-[11px] font-semibold transition-colors",
                        lineFilter === id
                          ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                          : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                      )}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <MumbaiRouteMap
                selectedLine={lineFilter}
                selectedStationCode={activeStation.code}
                onSelectStation={setSelectedStationCode}
              />
            </CardContent>
          </Card>

          {/* Searchable Station Selector */}
          <Card className="flex flex-col lg:col-span-4">
            <CardHeader>
              <CardTitle>Search Stations</CardTitle>
              <CardDescription>Search by code, English name, or Marathi script.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
                placeholder="e.g., Dadar, DR, दादर..."
                aria-label="Search Mumbai railway stations"
              />

              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {filteredStations.length === 0 ? (
                  <EmptyState
                    title="No matching stations"
                    description="Try clearing the search query or switching corridor filters."
                  />
                ) : (
                  filteredStations.map((station) => {
                    const selected = station.code === activeStation.code;
                    return (
                      <button
                        key={station.code}
                        type="button"
                        onClick={() => setSelectedStationCode(station.code)}
                        aria-pressed={selected}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors",
                          selected
                            ? "border-(--rp-accent) bg-(--rp-accent-soft)"
                            : "border-(--rp-border) bg-(--rp-surface) hover:border-(--rp-border-strong)",
                        )}
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-xs font-semibold text-(--rp-text)">
                            {station.name} ({station.code})
                          </span>
                          <span className="font-devanagari block truncate text-[11px] text-(--rp-text-muted)">
                            {station.nameMr}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-(--rp-accent)">
                          {station.lines.join("/")}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Station Details + Corridor Route Sequence */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>
                  {activeStation.name} ({activeStation.code})
                </CardTitle>
                <span className="font-mono text-xs text-(--rp-accent)">
                  {activeStation.platforms} Platforms
                </span>
              </div>
              <CardDescription className="font-devanagari">
                {activeStation.nameMr} ·{" "}
                {activeStation.isInterchange ? "Interchange Station" : "Corridor Station"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Panel className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-(--rp-text-muted)">
                  <MapPin className="h-3.5 w-3.5 text-(--rp-accent)" aria-hidden="true" />
                  <span className="font-mono tabular-nums">
                    {activeStation.lat.toFixed(4)}, {activeStation.lng.toFixed(4)}
                  </span>
                </span>
                <div className="flex gap-1.5">
                  {activeStation.lines.map((l) => (
                    <span
                      key={l}
                      className="rounded border border-(--rp-border) bg-(--rp-bg-elevated) px-2 py-0.5 font-mono text-[10px] font-semibold"
                    >
                      {RAILWAY_LINES[l].shortName}
                    </span>
                  ))}
                </div>
              </Panel>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <MonoLabel>ILLUSTRATIVE DEPARTURES (SIMULATED)</MonoLabel>
                  <div className="flex gap-1">
                    {(["DOWN", "UP"] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => setDirection(dir)}
                        aria-pressed={direction === dir}
                        className={cn(
                          "cursor-pointer rounded border px-2 py-0.5 font-mono text-[10px] font-semibold",
                          direction === dir
                            ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                            : "border-(--rp-border) text-(--rp-text-muted)",
                        )}
                      >
                        {dir}
                      </button>
                    ))}
                  </div>
                </div>
                {illustrativeDepartures.map((dep) => (
                  <Panel key={dep.departureId} className="flex items-center justify-between gap-2 p-3 text-xs">
                    <div>
                      <span className="font-display font-semibold text-(--rp-text)">
                        {dep.serviceType} → {dep.destinationCode}
                      </span>
                      <span className="block font-mono text-[11px] text-(--rp-text-muted)">
                        {dep.rakeLength}-Coach · {dep.illustrativePlatformLabel}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-crowd-moderate">
                      {dep.illustrativeTimeLabel}
                    </span>
                  </Panel>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Corridor Sequence + Rake Coach Layouts */}
          <Card className="lg:col-span-7">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle>{activeRoute.name}</CardTitle>
                  <CardDescription>
                    {activeRoute.coverageTier === "primary"
                      ? "Primary reference corridor"
                      : "Expanded multi-corridor coverage"}{" "}
                    · {activeRoute.direction} sequence
                  </CardDescription>
                </div>
                <div className="flex gap-1.5" role="group" aria-label="Train rake length">
                  {RAKE_LENGTHS.map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setRakeLength(len)}
                      aria-pressed={rakeLength === len}
                      className={cn(
                        "min-h-8 cursor-pointer rounded-md border px-2.5 font-mono text-xs font-semibold",
                        rakeLength === len
                          ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                          : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                      )}
                    >
                      {len}-Coach
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Route Station Strip */}
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-(--rp-border) bg-(--rp-surface) p-3">
                <Compass className="h-4 w-4 text-(--rp-accent)" aria-hidden="true" />
                {activeRoute.stationCodes.map((code, idx) => (
                  <div key={code} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedStationCode(code)}
                      className={cn(
                        "cursor-pointer rounded px-2 py-0.5 font-mono text-xs font-semibold",
                        code === activeStation.code
                          ? "bg-(--rp-accent) text-(--rp-accent-foreground)"
                          : "bg-(--rp-bg-elevated) text-(--rp-text)",
                      )}
                    >
                      {code}
                    </button>
                    {idx < activeRoute.stationCodes.length - 1 && (
                      <span className="text-(--rp-text-subtle)" aria-hidden="true">
                        →
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Eligible Coach Category Filter */}
              <div className="space-y-2">
                <MonoLabel>FILTER BY ELIGIBLE COACH CATEGORY</MonoLabel>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      aria-pressed={categoryFilter === cat}
                      className={cn(
                        "min-h-8 cursor-pointer rounded-md border px-2.5 text-xs font-semibold transition-colors",
                        categoryFilter === cat
                          ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                          : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                      )}
                    >
                      {cat === "all" ? "All Coaches" : COACH_CATEGORY_META[cat].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coach Layout Grid */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {coachConfig.coaches.map((coach) => {
                  const catMeta = COACH_CATEGORY_META[coach.category];
                  const highlighted =
                    categoryFilter === "all" || coach.category === categoryFilter;
                  const zone = platformZones.find((z) => z.zoneNumber === coach.coachNumber);

                  return (
                    <div
                      key={coach.coachNumber}
                      className={cn(
                        "rounded-lg border p-2.5 transition-opacity",
                        highlighted
                          ? "border-(--rp-accent)/45 bg-(--rp-surface)"
                          : "border-(--rp-border) bg-(--rp-bg-elevated) opacity-35",
                      )}
                    >
                      <div className="flex items-center justify-between font-mono text-xs">
                        <span className="font-bold text-(--rp-text)">C{coach.coachNumber}</span>
                        <span className="text-[10px] text-(--rp-accent)">{catMeta.shortTag}</span>
                      </div>
                      <p className="mt-1 truncate text-[11px] font-medium text-(--rp-text)">
                        {catMeta.label}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-(--rp-text-muted)">
                        <span>{coach.positionLabel}</span>
                        <span className="inline-flex items-center gap-0.5">
                          {coach.accessible && (
                            <Accessibility className="h-3 w-3 text-crowd-low" aria-label="Accessible / reserved" />
                          )}
                          {zone?.hasFobAccess && (
                            <ArrowUpRight className="h-3 w-3 text-crowd-moderate" aria-label="Near FOB" />
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs text-(--rp-text-subtle)">
                <TrainFront className="h-3.5 w-3.5 text-(--rp-accent)" aria-hidden="true" />
                <span>
                  Coach layouts and platform FOB markers are illustrative reference templates; see{" "}
                  <code className="font-mono">datasets/SOURCES.md</code> for provenance.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
