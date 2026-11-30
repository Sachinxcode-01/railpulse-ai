"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Camera,
  Clock,
  FlaskConical,
  MessageSquarePlus,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrainFront,
} from "lucide-react";
import {
  CROWD_LEVEL_META,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type RailwayLineId,
} from "@railpulse/constants";
import type { Direction, ServiceType } from "@railpulse/contracts";
import { AppShell } from "@/components/navigation/app-shell";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { FormField, Select } from "@/components/ui/form-controls";
import { CoachRadarSkeleton, MetricCardSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { CoachRadar } from "@/features/coach-radar/coach-radar";
import {
  QuickAiScanDialog,
  QuickManualReportDialog,
} from "@/features/dashboard/quick-actions-dialogs";
import { ForecastPanel } from "@/features/forecasting/forecast-panel";
import { RecommendationPanel } from "@/features/recommendations/recommendation-panel";
import { useStationDashboardQuery } from "@/hooks/use-dashboard-data";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

const LINE_IDS: readonly RailwayLineId[] = ["WR", "CR", "HR", "TH"];
const DIRECTIONS: readonly { id: Direction; label: string }[] = [
  { id: "DOWN", label: "DOWN (Suburban)" },
  { id: "UP", label: "UP (Terminus)" },
];
const SERVICE_TYPES: readonly ServiceType[] = ["Fast", "Slow", "Semi-Fast"];

export default function DashboardPage() {
  const selectedLine = useUiStore((s) => s.selectedLine);
  const setSelectedLine = useUiStore((s) => s.setSelectedLine);
  const selectedStationCode = useUiStore((s) => s.selectedStationCode);
  const setSelectedStationCode = useUiStore((s) => s.setSelectedStationCode);
  const selectedDirection = useUiStore((s) => s.selectedDirection);
  const setSelectedDirection = useUiStore((s) => s.setSelectedDirection);
  const selectedServiceType = useUiStore((s) => s.selectedServiceType);
  const setSelectedServiceType = useUiStore((s) => s.setSelectedServiceType);
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const setUseDemoAdapter = useUiStore((s) => s.setUseDemoAdapter);

  const [scanOpen, setScanOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const stationsForLine = useMemo(
    () => MUMBAI_STATIONS.filter((s) => s.lines.includes(selectedLine)),
    [selectedLine],
  );

  const activeStation =
    stationsForLine.find((s) => s.code === selectedStationCode) ?? stationsForLine[0]!;

  const queryParams = useMemo(
    () => ({
      line: selectedLine,
      stationCode: activeStation.code,
      direction: selectedDirection,
      serviceType: selectedServiceType,
    }),
    [selectedLine, activeStation.code, selectedDirection, selectedServiceType],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useStationDashboardQuery(queryParams);

  const activeTrain = data?.activeTrain ?? null;

  const averageConfidence = useMemo(() => {
    if (!activeTrain || activeTrain.coaches.length === 0) return 0;
    const sum = activeTrain.coaches.reduce((acc, c) => acc + c.confidence, 0);
    return sum / activeTrain.coaches.length;
  }, [activeTrain]);

  const overallCrowdLevel = useMemo(() => {
    if (!activeTrain) return "unknown" as const;
    const counts = activeTrain.coaches.map((c) => c.crowdLevel);
    if (counts.filter((l) => l === "severe").length >= 3) return "severe" as const;
    if (counts.filter((l) => l === "high" || l === "severe").length >= 4) return "high" as const;
    if (counts.some((l) => l === "moderate")) return "moderate" as const;
    return "low" as const;
  }, [activeTrain]);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Header + Quick Actions */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Heading as="h1" size="xl">
                Commuter Live Radar
              </Heading>
              {data?.dataSourceMode === "demo_adapter" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-crowd-moderate/40 bg-crowd-moderate/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-moderate">
                  <FlaskConical className="h-3 w-3" aria-hidden="true" />
                  DEMO ADAPTER
                </span>
              )}
            </div>
            <Text variant="muted" className="mt-1">
              {activeStation.name} ({activeStation.code}) ·{" "}
                <span className="font-devanagari">
                  {activeStation.nameMr}
                </span>{" "}
                · {RAILWAY_LINES[selectedLine].name}
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setScanOpen(true)}
              leftIcon={<Camera className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Quick AI Scan
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReportOpen(true)}
              leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Manual Report
            </Button>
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

        {/* 1-2 Interaction Commuter Controls: Line, Station, Direction, Service */}
        <Card aria-label="Journey filters" className="grid gap-4 p-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <MonoLabel className="mb-2 block">1. Railway Line</MonoLabel>
            <div className="grid grid-cols-4 gap-1.5">
              {LINE_IDS.map((lineId) => {
                const active = selectedLine === lineId;
                return (
                  <button
                    key={lineId}
                    type="button"
                    onClick={() => setSelectedLine(lineId)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-10 cursor-pointer rounded-lg border px-2 text-xs font-semibold transition-colors",
                      active
                        ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                        : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                    )}
                  >
                    {lineId}
                  </button>
                );
              })}
            </div>
          </div>

          <FormField label="2. Station" htmlFor="station-select">
            <Select
              id="station-select"
              value={activeStation.code}
              onChange={(e) => setSelectedStationCode(e.target.value)}
            >
              {stationsForLine.map((station) => (
                <option key={station.code} value={station.code}>
                  {station.name} ({station.code}) — {station.nameMr}
                </option>
              ))}
            </Select>
          </FormField>

          <div>
            <MonoLabel className="mb-2 block">3. Direction</MonoLabel>
            <div className="grid grid-cols-2 gap-1.5">
              {DIRECTIONS.map((dir) => {
                const active = selectedDirection === dir.id;
                return (
                  <button
                    key={dir.id}
                    type="button"
                    onClick={() => setSelectedDirection(dir.id)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-10 cursor-pointer rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                      active
                        ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                        : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                    )}
                  >
                    {dir.id}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <MonoLabel className="mb-2 block">4. Train Service</MonoLabel>
            <div className="grid grid-cols-3 gap-1.5">
              {SERVICE_TYPES.map((svc) => {
                const active = selectedServiceType === svc;
                return (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => setSelectedServiceType(svc)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-10 cursor-pointer rounded-lg border px-2 text-xs font-semibold transition-colors",
                      active
                        ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                        : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted) hover:text-(--rp-text)",
                    )}
                  >
                    {svc}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <MetricCardSkeleton />
              <MetricCardSkeleton />
              <MetricCardSkeleton />
            </div>
            <CoachRadarSkeleton />
          </div>
        )}

        {/* Error State */}
        {isError && (
          <ErrorState
            title="Unable to load station telemetry"
            description={error instanceof Error ? error.message : "Network error."}
            errorCode="DASHBOARD_QUERY_ERR"
            onRetry={() => void refetch()}
          />
        )}

        {/* Unconnected Backend State (Honest Unknown-Data State) */}
        {!isLoading && !isError && data?.dataSourceMode === "unconnected" && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-start gap-3">
                <Radio className="mt-0.5 h-5 w-5 shrink-0 text-(--rp-accent)" aria-hidden="true" />
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Heading as="h2" size="sm">
                      Live AWS Telemetry Not Yet Connected ({activeStation.name})
                    </Heading>
                    <CrowdBadge level="unknown" size="sm" />
                  </div>
                  <Text variant="muted">
                    Real-time DynamoDB commuter reports and Amazon Rekognition visible-density
                    endpoints will connect in the backend integration phase. RailPulse AI never
                    presents simulated data as live railway telemetry.
                  </Text>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Button size="sm" onClick={() => setUseDemoAdapter(true)}>
                      Enable Explicit Demo Adapter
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

            <Card className="p-5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-crowd-low" aria-hidden="true" />
                <Heading as="h2" size="sm">
                  Platform Safety Guidance
                </Heading>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-(--rp-text-muted)">
                {data.safetyGuidance.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </Card>
          </div>
        )}

        {/* Active Dashboard View (Live AWS or Explicit Demo Adapter) */}
        {!isLoading && !isError && data && data.dataSourceMode !== "unconnected" && (
          <div className="space-y-6">
            {/* Overview KPI Row */}
            <div className="grid gap-4 sm:grid-cols-3">
              <Card className="p-5">
                <MonoLabel>CURRENT CROWD OVERVIEW</MonoLabel>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <CrowdBadge level={overallCrowdLevel} />
                  <span className="font-mono text-xs text-(--rp-text-muted)">
                    {activeTrain?.trainCode ?? "No active rake"}
                  </span>
                </div>
                <Text variant="caption" className="mt-2">
                  {activeTrain
                    ? `PF ${activeTrain.platform} · ${activeTrain.serviceType} · ${activeTrain.direction}`
                    : "Awaiting next train snapshot"}
                </Text>
              </Card>

              <Card className="p-5">
                <MonoLabel>RECOMMENDED COACHES</MonoLabel>
                <div className="mt-3 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-crowd-low" aria-hidden="true" />
                  <span className="font-display text-lg font-bold text-(--rp-text)">
                    {activeTrain && activeTrain.recommendedCoachNumbers.length > 0
                      ? `Coach ${activeTrain.recommendedCoachNumbers.join(", ")}`
                      : "Insufficient data"}
                  </span>
                </div>
                <Text variant="caption" className="mt-2">
                  Comparatively lighter doorway density across 12 coaches.
                </Text>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <MonoLabel>CONFIDENCE &amp; FRESHNESS</MonoLabel>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => void refetch()}
                    aria-label="Refresh station telemetry"
                    className="h-7 w-7"
                  >
                    <RefreshCw
                      className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
                      aria-hidden="true"
                    />
                  </Button>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <ConfidenceIndicator confidence={averageConfidence} />
                  <FreshnessIndicator updatedAt={data.updatedAtIso} />
                </div>
              </Card>
            </div>

            {/* 12-Coach Interactive Radar */}
            <CoachRadar
              snapshot={activeTrain}
              isLoading={isFetching && !activeTrain}
              onRetry={() => void refetch()}
            />

            {/* Crowd-Aware Recommendation Panel */}
            {activeTrain && <RecommendationPanel snapshot={activeTrain} />}

            {/* Statistical Crowd Forecast Panel */}
            <ForecastPanel
              line={selectedLine}
              stationCode={activeStation.code}
              direction={selectedDirection}
              serviceType={selectedServiceType}
              useDemoAdapter={useDemoAdapter}
              upcomingTrains={data.upcomingTrains}
            />

            {/* Platform Congestion + Upcoming Trains */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle>Platform Congestion Overview ({activeStation.code})</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.platformZones.length === 0 ? (
                    <EmptyState
                      title="No platform zone data"
                      description="Platform congestion zones will appear once observations arrive."
                    />
                  ) : (
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {data.platformZones.map((zone) => {
                        const meta = CROWD_LEVEL_META[zone.crowdLevel];
                        return (
                          <div
                            key={zone.zoneNumber}
                            className="rounded-lg border p-2.5"
                            style={{
                              borderColor: `${meta.hex}55`,
                              backgroundColor: `${meta.hex}14`,
                            }}
                          >
                            <div className="flex items-center justify-between font-mono text-[10px]">
                              <span className="font-bold text-(--rp-text)">Z{zone.zoneNumber}</span>
                              {zone.hasFobAccess && (
                                <span className="inline-flex items-center gap-0.5 text-(--rp-text-muted)">
                                  FOB
                                  <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                            <p
                              className="mt-1 font-mono text-xs font-bold tabular-nums"
                              style={{ color: meta.hex }}
                            >
                              {zone.densityScore !== null ? `${zone.densityScore}%` : "--"}
                            </p>
                            <p className="font-mono text-[10px]" style={{ color: meta.hex }}>
                              {meta.shortCode}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle>Upcoming Train Crowd Estimates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.upcomingTrains.length === 0 ? (
                    <EmptyState
                      title="No upcoming trains"
                      description="No upcoming train estimates for this filter."
                    />
                  ) : (
                    data.upcomingTrains.map((train) => (
                      <Panel key={train.trainId} className="space-y-2 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <TrainFront
                              className="h-4 w-4 text-(--rp-accent)"
                              aria-hidden="true"
                            />
                            <span className="font-display text-xs font-bold">
                              {train.trainCode}
                            </span>
                          </div>
                          <CrowdBadge level={train.overallCrowdLevel} size="sm" compact />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-(--rp-text-muted)">
                          <span className="font-mono">
                            PF {train.platform} · ETA {train.etaMinutes}m · Best C
                            {train.recommendedCoachNumbers.join(", ")}
                          </span>
                          <ConfidenceIndicator confidence={train.overallConfidence} compact />
                        </div>
                      </Panel>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recent Reports + Safety Guidance */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <CardHeader>
                  <CardTitle>Recent Crowd Reports</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {data.recentReports.length === 0 ? (
                    <EmptyState
                      title="No recent reports"
                      description="Submit a quick manual report or doorway scan to contribute."
                    />
                  ) : (
                    data.recentReports.map((rep) => (
                      <Panel
                        key={rep.reportId}
                        className="flex flex-wrap items-start justify-between gap-3 p-3.5"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-(--rp-text)">
                              Coach {rep.coachNumber} · {rep.trainCode}
                            </span>
                            <CrowdBadge level={rep.crowdLevel} size="sm" compact />
                            {rep.source === "demo_simulation" && (
                              <span className="rounded bg-crowd-moderate/15 px-1.5 py-0.5 font-mono text-[10px] text-crowd-moderate">
                                DEMO
                              </span>
                            )}
                          </div>
                          {rep.note && <Text variant="caption">{rep.note}</Text>}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-(--rp-text-muted)">
                          <ConfidenceIndicator confidence={rep.confidence} compact />
                          <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {new Date(rep.reportedAtIso).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </Panel>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card variant="accent" className="lg:col-span-5">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-crowd-low" aria-hidden="true" />
                    <CardTitle>Commuter Safety Guidance</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-xs leading-relaxed text-(--rp-text-muted)">
                    {data.safetyGuidance.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Quick Action Dialogs */}
        <QuickManualReportDialog
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          params={queryParams}
          trainCode={activeTrain?.trainCode ?? `${selectedLine}-NEXT`}
        />
        <QuickAiScanDialog
          open={scanOpen}
          onClose={() => setScanOpen(false)}
          params={queryParams}
        />
      </div>
    </AppShell>
  );
}
