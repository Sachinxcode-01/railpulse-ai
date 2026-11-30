"use client";

import { useQuery } from "@tanstack/react-query";
import type { RailwayLineId } from "@railpulse/constants";
import type { RakeLength } from "@railpulse/contracts";
import {
  fetchPlatformHeatmap,
  type HeatmapDemoPreset,
} from "@/services/heatmap-api";
import { useUiStore } from "@/stores/ui-store";

export function usePlatformHeatmapQuery(params: {
  line: RailwayLineId;
  stationCode: string;
  zoneCount: RakeLength;
  demoPreset: HeatmapDemoPreset;
}) {
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const isOffline = useUiStore((s) => s.isOffline);

  return useQuery({
    queryKey: [
      "platform-heatmap",
      params.line,
      params.stationCode,
      params.zoneCount,
      useDemoAdapter ? params.demoPreset : "live",
    ],
    queryFn: () =>
      fetchPlatformHeatmap({
        ...params,
        useDemoAdapter,
      }),
    enabled: !isOffline || useDemoAdapter,
    staleTime: 25_000,
    refetchInterval: isOffline ? false : 30_000,
  });
}
