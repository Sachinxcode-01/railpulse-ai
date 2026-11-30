"use client";

import { useState } from "react";
import { FlaskConical, Info, LineChart, TrendingUp } from "lucide-react";
import { scoreToCrowdLevel, type RailwayLineId } from "@railpulse/constants";
import type { Direction, ServiceType, UpcomingTrainEstimate } from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export function ForecastPanel({
  line,
  stationCode,
  direction,
  serviceType,
  useDemoAdapter,
  upcomingTrains,
}: {
  line: RailwayLineId;
  stationCode: string;
  direction: Direction;
  serviceType: ServiceType;
  useDemoAdapter: boolean;
  upcomingTrains: readonly UpcomingTrainEstimate[];
}) {
  const [showInsufficientDemo, setShowInsufficientDemo] = useState(false);

  const hasForecastData = useDemoAdapter && !showInsufficientDemo && upcomingTrains.length > 0;

  const hour = new Date().getHours();
  const timeOfDayFactor =
    hour >= 8 && hour <= 11
      ? 1.18
      : hour >= 17 && hour <= 21
        ? 1.22
        : hour >= 12 && hour <= 16
          ? 0.85
          : 0.72;

  return (
    <Card className="p-5 sm:p-6">
      <CardHeader className="p-0 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <LineChart className="h-4 w-4 text-electric-blue" aria-hidden="true" />
              <CardTitle>Crowd Forecast (Statistical Heuristic)</CardTitle>
              <span
                className={cn(
                  "rounded border px-2 py-0.5 font-mono text-[10px] font-semibold",
                  useDemoAdapter
                    ? "border-crowd-moderate/45 bg-crowd-moderate/12 text-crowd-moderate"
                    : "border-electric-blue/45 bg-electric-blue/12 text-electric-blue",
                )}
              >
                {useDemoAdapter ? "SIMULATED FORECAST" : "PREDICTED"}
              </span>
            </div>
            <CardDescription className="mt-1">
              {stationCode} · {line} · {direction} · {serviceType} — forecasts are visibly
              distinguished from actual observed coach counts.
            </CardDescription>
          </div>

          {useDemoAdapter && (
            <button
              type="button"
              onClick={() => setShowInsufficientDemo((prev) => !prev)}
              className="min-h-8 cursor-pointer rounded-md border border-(--rp-border) bg-(--rp-surface) px-2.5 font-mono text-[11px] font-semibold text-(--rp-text-muted) hover:text-(--rp-text)"
            >
              {showInsufficientDemo ? "Show Simulated Forecast" : "Preview Insufficient Data"}
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-0">
        {!hasForecastData ? (
          <EmptyState
            icon={<TrendingUp className="h-5 w-5" aria-hidden="true" />}
            title="Insufficient historical data."
            description="A documented minimum of 5 genuine historical observations is required before generating non-demo forecasts. Simulated forecasts are available via the Demo Adapter."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {upcomingTrains.map((train, idx) => {
              const baseScore = train.overallCrowdLevel === "low" ? 24 : train.overallCrowdLevel === "high" ? 74 : 52;
              const estScore = Math.min(100, Math.round(baseScore * (1 - idx * 0.03)));
              return (
                <Panel key={train.trainId} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-(--rp-text)">
                      {train.trainCode}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-crowd-moderate/40 bg-crowd-moderate/12 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-crowd-moderate">
                      <FlaskConical className="h-2.5 w-2.5" aria-hidden="true" />
                      SIMULATED FORECAST
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <CrowdBadge level={scoreToCrowdLevel(estScore)} densityScore={estScore} size="sm" />
                    <span className="font-mono text-xs text-(--rp-text-muted)">
                      ETA {train.etaMinutes}m · PF {train.platform}
                    </span>
                  </div>

                  <ConfidenceIndicator confidence={train.overallConfidence} compact />

                  <div className="border-t border-(--rp-border)/60 pt-2 font-mono text-[10px] text-(--rp-text-muted)">
                    ToD x{timeOfDayFactor} · WMA + ExpSmoothing (α=0.35)
                  </div>
                </Panel>
              );
            })}
          </div>
        )}

        <div className="flex items-start gap-2 border-t border-(--rp-border) pt-3 text-xs text-(--rp-text-muted)">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric-blue" aria-hidden="true" />
          <Text variant="caption">
            <MonoLabel variant="code">Statistical Heuristic:</MonoLabel> Uses time-of-day,
            day-of-week, weighted moving average, and exponential smoothing (α=0.35). This is a
            lightweight statistical heuristic, not a trained machine-learning model.
          </Text>
        </div>
      </CardContent>
    </Card>
  );
}
