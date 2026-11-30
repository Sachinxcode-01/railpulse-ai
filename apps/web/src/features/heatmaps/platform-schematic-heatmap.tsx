"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CROWD_LEVEL_META } from "@railpulse/constants";
import type { PlatformCongestionZone, PlatformHeatmapResponse } from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Button } from "@/components/ui/button";
import { Card, Panel } from "@/components/ui/card";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export function PlatformSchematicHeatmap({
  heatmap,
}: {
  heatmap: PlatformHeatmapResponse;
}) {
  const [selectedZoneNumber, setSelectedZoneNumber] = useState<number>(8);
  const [zoomScale, setZoomScale] = useState<1 | 1.25 | 1.5>(1);

  const selectedZone: PlatformCongestionZone =
    heatmap.zones.find((z) => z.zoneNumber === selectedZoneNumber) ?? heatmap.zones[0]!;

  const isPartialCoverage =
    heatmap.stationWideReliability === "partial_single_zone" ||
    heatmap.stationWideReliability === "sparse";

  return (
    <Card className="p-4 sm:p-6">
      {/* Header & Schematic Disclaimer */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-(--rp-accent)/40 bg-(--rp-accent-soft) px-2.5 py-0.5 font-mono text-[10px] font-semibold text-(--rp-accent)">
              SCHEMATIC DIAGRAM · NOT A PHYSICAL FLOORPLAN
            </span>
            {heatmap.isDemoData && (
              <span className="rounded-full border border-crowd-moderate/40 bg-crowd-moderate/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-moderate">
                DEMO SIMULATION
              </span>
            )}
            <FreshnessIndicator updatedAt={heatmap.updatedAtIso} />
          </div>
          <h2 className="mt-2 font-display text-lg font-bold text-(--rp-text)">
            Platform-Zone Schematic Heatmap ({heatmap.stationCode} · {heatmap.zoneCount} Zones)
          </h2>
        </div>

        {/* Mobile-friendly Schematic Zoom Controls */}
        <div className="flex items-center gap-1.5" role="group" aria-label="Schematic zoom controls">
          <Button
            variant="secondary"
            size="icon"
            aria-label="Zoom out schematic"
            disabled={zoomScale <= 1}
            onClick={() => setZoomScale((z) => (z === 1.5 ? 1.25 : 1))}
            className="h-9 w-9"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </Button>
          <span className="min-w-12 text-center font-mono text-xs tabular-nums text-(--rp-text-muted)">
            {Math.round(zoomScale * 100)}%
          </span>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Zoom in schematic"
            disabled={zoomScale >= 1.5}
            onClick={() => setZoomScale((z) => (z === 1 ? 1.25 : 1.5))}
            className="h-9 w-9"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Partial Coverage / Single-Zone Honesty Warning */}
      {isPartialCoverage && (
        <div
          role="note"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-crowd-moderate/40 bg-crowd-moderate/12 p-3.5 text-xs text-(--rp-text)"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-crowd-moderate" aria-hidden="true" />
          <div>
            <span className="font-semibold">
              Partial Coverage ({heatmap.observedZoneCount}/{heatmap.zoneCount} zones observed):
            </span>{" "}
            <span className="text-(--rp-text-muted)">{heatmap.methodologyNote}</span>
          </div>
        </div>
      )}

      {/* Horizontal Scrollable SVG + CSS Schematic Strip */}
      <div className="overflow-x-auto pb-2">
        <div
          className="flex gap-2 transition-transform duration-200 origin-left"
          style={{
            minWidth: `${heatmap.zoneCount * 76 * zoomScale}px`,
          }}
          role="group"
          aria-label="Platform congestion zones"
        >
          {heatmap.zones.map((zone) => {
            const meta = CROWD_LEVEL_META[zone.crowdLevel];
            const isSelected = zone.zoneNumber === selectedZone.zoneNumber;

            return (
              <button
                key={zone.zoneNumber}
                type="button"
                onClick={() => setSelectedZoneNumber(zone.zoneNumber)}
                aria-pressed={isSelected}
                aria-label={`Zone ${zone.zoneNumber}, ${meta.label}, ${zone.reportCount} reports`}
                className={cn(
                  "flex min-h-32 flex-1 cursor-pointer flex-col justify-between rounded-xl border p-2.5 text-left transition-[background-color,border-color,box-shadow] duration-300",
                  isSelected ? "ring-2 ring-(--rp-accent)" : "",
                )}
                style={{
                  borderColor: isSelected ? "var(--rp-accent)" : `${meta.hex}66`,
                  background: `linear-gradient(180deg, ${meta.hex}29 0%, ${meta.hex}0D 100%)`,
                }}
              >
                <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                  <span className="font-bold text-(--rp-text)">Z{zone.zoneNumber}</span>
                  {zone.hasFobAccess && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-(--rp-bg)/80 px-1 py-0.5 text-[9px] text-(--rp-text-muted)">
                      FOB
                      <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="my-2">
                  <span
                    className="block font-mono text-sm font-bold tabular-nums transition-colors duration-300"
                    style={{ color: meta.hex }}
                  >
                    {zone.densityScore !== null ? `${zone.densityScore}%` : "UNK"}
                  </span>
                  <span className="font-mono text-[10px]" style={{ color: meta.hex }}>
                    {meta.shortCode}
                  </span>
                </div>

                <div className="space-y-0.5 border-t border-(--rp-border)/60 pt-1.5 font-mono text-[9px] text-(--rp-text-muted)">
                  <span className="block">{zone.reportCount} rpts</span>
                  <span className="block">{Math.round(zone.confidence * 100)}% conf</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Zone Inspector */}
      <Panel className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold text-(--rp-text)">
              Platform Zone {selectedZone.zoneNumber}
              {selectedZone.hasFobAccess ? " (Foot-Over-Bridge Access)" : ""}
            </span>
            <CrowdBadge
              level={selectedZone.crowdLevel}
              {...(selectedZone.densityScore !== null
                ? { densityScore: selectedZone.densityScore }
                : {})}
            />
          </div>
          <Text variant="caption">
            {selectedZone.crowdLevel === "unknown"
              ? "No recent observations for this zone. Unknown status is preserved instead of extrapolating adjacent zones."
              : CROWD_LEVEL_META[selectedZone.crowdLevel].description}
          </Text>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-(--rp-border) pt-3 font-mono text-xs sm:border-t-0 sm:pt-0">
          <div>
            <MonoLabel className="block text-[10px]">REPORTS</MonoLabel>
            <span className="text-sm font-bold tabular-nums">{selectedZone.reportCount}</span>
          </div>
          <div>
            <MonoLabel className="block text-[10px]">CONFIDENCE</MonoLabel>
            <div className="mt-0.5">
              <ConfidenceIndicator confidence={selectedZone.confidence} compact />
            </div>
          </div>
          <div>
            <MonoLabel className="block text-[10px]">FRESHNESS</MonoLabel>
            <span className="text-xs font-semibold">
              {selectedZone.updatedAtIso
                ? new Date(selectedZone.updatedAtIso).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "No data"}
            </span>
          </div>
        </div>
      </Panel>
    </Card>
  );
}
