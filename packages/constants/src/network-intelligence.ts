import {
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type CoachCategory,
  type RailwayLineId,
} from "./index";

export type RakeLength = 9 | 12 | 15;
export type Direction = "UP" | "DOWN";
export type ServiceType = "Fast" | "Slow" | "Semi-Fast";

export interface CoachSlot {
  coachNumber: number;
  category: CoachCategory;
  positionLabel: "Front" | "Middle" | "Rear";
  accessible: boolean;
}

export interface CoachConfiguration {
  id: string;
  rakeLength: RakeLength;
  line: RailwayLineId;
  coaches: CoachSlot[];
  isIllustrative: true;
}

export interface CorridorRoute {
  line: RailwayLineId;
  name: string;
  direction: Direction;
  stationCodes: string[];
  coverageTier: "primary" | "expanded";
}

export interface PlatformZoneDefinition {
  zoneNumber: number;
  hasFobAccess: boolean;
  landmarkHint: string;
}

export interface IllustrativeDeparture {
  departureId: string;
  line: RailwayLineId;
  stationCode: string;
  direction: Direction;
  serviceType: ServiceType;
  destinationCode: string;
  rakeLength: RakeLength;
  illustrativeTimeLabel: string;
  illustrativePlatformLabel: string;
  isSimulatedSchedule: true;
}

/**
 * Western Line (WR) is the prioritized primary corridor with full station ordering;
 * Central (CR), Harbour (HR), and Trans-Harbour (TH) provide expanded multi-corridor coverage.
 */
export const CORRIDOR_ROUTES: readonly CorridorRoute[] = [
  {
    line: "WR",
    name: "Western Line (Churchgate – Borivali)",
    direction: "DOWN",
    stationCodes: ["CCG", "DR", "BA", "ADH", "BVI"],
    coverageTier: "primary",
  },
  {
    line: "WR",
    name: "Western Line (Borivali – Churchgate)",
    direction: "UP",
    stationCodes: ["BVI", "ADH", "BA", "DR", "CCG"],
    coverageTier: "primary",
  },
  {
    line: "CR",
    name: "Central Line (CSMT – Thane)",
    direction: "DOWN",
    stationCodes: ["CSMT", "DR", "CLA", "GC", "TNA"],
    coverageTier: "expanded",
  },
  {
    line: "CR",
    name: "Central Line (Thane – CSMT)",
    direction: "UP",
    stationCodes: ["TNA", "GC", "CLA", "DR", "CSMT"],
    coverageTier: "expanded",
  },
  {
    line: "HR",
    name: "Harbour Line (CSMT – Vashi)",
    direction: "DOWN",
    stationCodes: ["CSMT", "CLA", "VSH"],
    coverageTier: "expanded",
  },
  {
    line: "HR",
    name: "Harbour Line (Vashi – CSMT)",
    direction: "UP",
    stationCodes: ["VSH", "CLA", "CSMT"],
    coverageTier: "expanded",
  },
  {
    line: "TH",
    name: "Trans-Harbour Line (Thane – Vashi)",
    direction: "DOWN",
    stationCodes: ["TNA", "VSH"],
    coverageTier: "expanded",
  },
  {
    line: "TH",
    name: "Trans-Harbour Line (Vashi – Thane)",
    direction: "UP",
    stationCodes: ["VSH", "TNA"],
    coverageTier: "expanded",
  },
];

const RAKE_TEMPLATES: Record<RakeLength, readonly CoachCategory[]> = {
  9: [
    "luggage",
    "general",
    "ladies",
    "first_class",
    "general",
    "divyangjan",
    "ladies",
    "general",
    "luggage",
  ],
  12: [
    "luggage",
    "general",
    "ladies",
    "general",
    "first_class",
    "general",
    "general",
    "divyangjan",
    "first_class",
    "ladies",
    "general",
    "luggage",
  ],
  15: [
    "luggage",
    "general",
    "ladies",
    "general",
    "first_class",
    "general",
    "general",
    "divyangjan",
    "first_class",
    "general",
    "ladies",
    "general",
    "general",
    "first_class",
    "luggage",
  ],
};

function getPositionLabel(index: number, total: number): CoachSlot["positionLabel"] {
  if (index < total / 3) return "Front";
  if (index < (total * 2) / 3) return "Middle";
  return "Rear";
}

export function getCoachConfiguration(
  line: RailwayLineId,
  rakeLength: RakeLength,
): CoachConfiguration {
  const categories = RAKE_TEMPLATES[rakeLength];
  return {
    id: `${line.toLowerCase()}-${rakeLength}c-illustrative`,
    rakeLength,
    line,
    isIllustrative: true,
    coaches: categories.map((category, idx) => ({
      coachNumber: idx + 1,
      category,
      positionLabel: getPositionLabel(idx, categories.length),
      accessible: category === "divyangjan" || category === "ladies",
    })),
  };
}

export function getPlatformZones(rakeLength: RakeLength): PlatformZoneDefinition[] {
  const fobZones = new Set(rakeLength === 9 ? [3, 6] : rakeLength === 15 ? [3, 8, 12] : [3, 8]);
  return Array.from({ length: rakeLength }, (_, idx) => {
    const zoneNumber = idx + 1;
    const hasFobAccess = fobZones.has(zoneNumber);
    return {
      zoneNumber,
      hasFobAccess,
      landmarkHint: hasFobAccess
        ? "Foot-over-bridge / staircase cluster (illustrative)"
        : zoneNumber <= 2 || zoneNumber >= rakeLength - 1
          ? "Platform end approach"
          : "Mid-platform waiting bay",
    };
  });
}

export function getIllustrativeDepartures(
  line: RailwayLineId,
  stationCode: string,
  direction: Direction,
): IllustrativeDeparture[] {
  const route =
    CORRIDOR_ROUTES.find((r) => r.line === line && r.direction === direction) ??
    CORRIDOR_ROUTES[0]!;
  const destinationCode = route.stationCodes[route.stationCodes.length - 1] ?? "DR";

  return [
    {
      departureId: `sim-${line.toLowerCase()}-${stationCode.toLowerCase()}-1`,
      line,
      stationCode,
      direction,
      serviceType: "Fast",
      destinationCode,
      rakeLength: line === "WR" ? 15 : 12,
      illustrativeTimeLabel: "T+03 min (Illustrative)",
      illustrativePlatformLabel: "PF 4 (Simulated)",
      isSimulatedSchedule: true,
    },
    {
      departureId: `sim-${line.toLowerCase()}-${stationCode.toLowerCase()}-2`,
      line,
      stationCode,
      direction,
      serviceType: "Slow",
      destinationCode,
      rakeLength: 12,
      illustrativeTimeLabel: "T+08 min (Illustrative)",
      illustrativePlatformLabel: "PF 2 (Simulated)",
      isSimulatedSchedule: true,
    },
    {
      departureId: `sim-${line.toLowerCase()}-${stationCode.toLowerCase()}-3`,
      line,
      stationCode,
      direction,
      serviceType: "Semi-Fast",
      destinationCode,
      rakeLength: 9,
      illustrativeTimeLabel: "T+14 min (Illustrative)",
      illustrativePlatformLabel: "PF 4 (Simulated)",
      isSimulatedSchedule: true,
    },
  ];
}

export interface RailGeoJsonFeature {
  type: "Feature";
  properties: Record<string, string | number | boolean | readonly string[]>;
  geometry:
    | { type: "LineString"; coordinates: [number, number][] }
    | { type: "Point"; coordinates: [number, number] };
}

export interface RailGeoJsonCollection {
  type: "FeatureCollection";
  features: RailGeoJsonFeature[];
}

export function buildMumbaiRailGeoJson(filterLine?: RailwayLineId): RailGeoJsonCollection {
  const features: RailGeoJsonFeature[] = [];
  const stationByCode = new Map(MUMBAI_STATIONS.map((s) => [s.code, s]));

  const downRoutes = CORRIDOR_ROUTES.filter(
    (r) => r.direction === "DOWN" && (!filterLine || r.line === filterLine),
  );

  for (const route of downRoutes) {
    const coords: [number, number][] = [];
    for (const code of route.stationCodes) {
      const station = stationByCode.get(code);
      if (station) {
        coords.push([station.lng, station.lat]);
      }
    }
    if (coords.length >= 2) {
      features.push({
        type: "Feature",
        properties: {
          featureKind: "corridor",
          line: route.line,
          name: route.name,
          color: RAILWAY_LINES[route.line].accentHex,
          coverageTier: route.coverageTier,
        },
        geometry: {
          type: "LineString",
          coordinates: coords,
        },
      });
    }
  }

  for (const station of MUMBAI_STATIONS) {
    if (filterLine && !station.lines.includes(filterLine)) continue;
    features.push({
      type: "Feature",
      properties: {
        featureKind: "station",
        code: station.code,
        name: station.name,
        nameMr: station.nameMr,
        lines: station.lines,
        isInterchange: station.isInterchange,
        platforms: station.platforms,
      },
      geometry: {
        type: "Point",
        coordinates: [station.lng, station.lat],
      },
    });
  }

  return {
    type: "FeatureCollection",
    features,
  };
}
