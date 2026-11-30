import {
  getPlatformZones,
  scoreToCrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import {
  PlatformHeatmapResponseSchema,
  type PlatformHeatmapResponse,
  type RakeLength,
} from "@railpulse/contracts";
import { getWebEnv } from "../config/env";

export type HeatmapDemoPreset = "full_demo" | "single_zone_demo";

function getConfiguredApiBaseUrl(): string | null {
  if (!process.env.NEXT_PUBLIC_API_BASE_URL) {
    return null;
  }
  return getWebEnv().NEXT_PUBLIC_API_BASE_URL;
}

export function buildLocalDemoHeatmap(params: {
  line: RailwayLineId;
  stationCode: string;
  zoneCount: RakeLength;
  preset: HeatmapDemoPreset;
}): PlatformHeatmapResponse {
  const defs = getPlatformZones(params.zoneCount);
  const nowIso = new Date(Date.now() - 60_000).toISOString();

  if (params.preset === "single_zone_demo") {
    const zones = defs.map((def) => {
      if (def.zoneNumber === 8) {
        return {
          zoneNumber: 8,
          crowdLevel: "low" as const,
          densityScore: 24,
          hasFobAccess: def.hasFobAccess,
          reportCount: 1,
          confidence: 0.78,
          updatedAtIso: nowIso,
          informationKind: "simulated" as const,
        };
      }
      return {
        zoneNumber: def.zoneNumber,
        crowdLevel: "unknown" as const,
        densityScore: null,
        hasFobAccess: def.hasFobAccess,
        reportCount: 0,
        confidence: 0,
        informationKind: "simulated" as const,
      };
    });

    return {
      stationCode: params.stationCode,
      line: params.line,
      zoneCount: params.zoneCount,
      observedZoneCount: 1,
      coverageRatio: Number((1 / params.zoneCount).toFixed(2)),
      stationWideReliability: "partial_single_zone",
      isSchematicDiagram: true,
      isDemoData: true,
      zones,
      updatedAtIso: nowIso,
      methodologyNote:
        "DEMO ADAPTER (Single-Zone Example): Only Zone 8 was photographed. Unobserved zones remain Unknown and do NOT imply station-wide accuracy.",
    };
  }

  const demoScores = [34, 72, 85, 61, 52, 79, 64, 24, 48, 41, 28, 33, 56, 44, 30];
  const zones = defs.map((def, idx) => {
    const score = demoScores[idx % demoScores.length] ?? 45;
    return {
      zoneNumber: def.zoneNumber,
      crowdLevel: scoreToCrowdLevel(score),
      densityScore: score,
      hasFobAccess: def.hasFobAccess,
      reportCount: (idx % 4) + 1,
      confidence: 0.82,
      updatedAtIso: nowIso,
      informationKind: "simulated" as const,
    };
  });

  return {
    stationCode: params.stationCode,
    line: params.line,
    zoneCount: params.zoneCount,
    observedZoneCount: params.zoneCount,
    coverageRatio: 1,
    stationWideReliability: "multi_zone",
    isSchematicDiagram: true,
    isDemoData: true,
    zones,
    updatedAtIso: nowIso,
    methodologyNote:
      "DEMO ADAPTER: Simulated multi-zone schematic for UI evaluation. Not a verified physical station layout.",
  };
}

export async function fetchPlatformHeatmap(params: {
  line: RailwayLineId;
  stationCode: string;
  zoneCount: RakeLength;
  useDemoAdapter: boolean;
  demoPreset: HeatmapDemoPreset;
}): Promise<PlatformHeatmapResponse> {
  if (params.useDemoAdapter) {
    return buildLocalDemoHeatmap({
      line: params.line,
      stationCode: params.stationCode,
      zoneCount: params.zoneCount,
      preset: params.demoPreset,
    });
  }

  const baseUrl = getConfiguredApiBaseUrl();
  if (!baseUrl) {
    const defs = getPlatformZones(params.zoneCount);
    return {
      stationCode: params.stationCode,
      line: params.line,
      zoneCount: params.zoneCount,
      observedZoneCount: 0,
      coverageRatio: 0,
      stationWideReliability: "none",
      isSchematicDiagram: true,
      isDemoData: false,
      zones: defs.map((d) => ({
        zoneNumber: d.zoneNumber,
        crowdLevel: "unknown",
        densityScore: null,
        hasFobAccess: d.hasFobAccess,
        reportCount: 0,
        confidence: 0,
        informationKind: "observed",
      })),
      updatedAtIso: new Date().toISOString(),
      methodologyNote:
        "Live AWS backend is not connected yet. All platform zones remain Unknown until genuine commuter reports or AI scans arrive.",
    };
  }

  const search = new URLSearchParams({
    line: params.line,
    zoneCount: String(params.zoneCount),
    includeSimulated: "false",
  });

  const res = await fetch(
    `${baseUrl.replace(/\/$/, "")}/v1/stations/${encodeURIComponent(params.stationCode)}/heatmap?${search.toString()}`,
    { headers: { Accept: "application/json" } },
  );

  if (!res.ok) {
    throw new Error(`Failed to load platform heatmap (${res.status}).`);
  }

  const json = (await res.json()) as { data?: unknown };
  const parsed = PlatformHeatmapResponseSchema.safeParse(json.data ?? json);
  if (!parsed.success) {
    throw new Error("Invalid platform heatmap contract from backend.");
  }
  return parsed.data;
}
