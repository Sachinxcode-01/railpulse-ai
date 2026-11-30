export type RailwayLineId = "WR" | "CR" | "HR" | "TH";

export type CrowdLevel = "low" | "moderate" | "high" | "severe" | "unknown";

export type CoachCategory = "general" | "ladies" | "first_class" | "divyangjan" | "luggage";

export interface RailwayLineMeta {
  id: RailwayLineId;
  name: string;
  shortName: string;
  accentHex: string;
  corridor: string;
}

export interface StationMeta {
  code: string;
  name: string;
  nameMr: string;
  lines: readonly RailwayLineId[];
  isInterchange: boolean;
  platforms: number;
  lat: number;
  lng: number;
}

export const RAILWAY_LINES: Record<RailwayLineId, RailwayLineMeta> = {
  WR: {
    id: "WR",
    name: "Western Line",
    shortName: "Western",
    accentHex: "#22D3EE",
    corridor: "Churchgate – Virar",
  },
  CR: {
    id: "CR",
    name: "Central Line",
    shortName: "Central",
    accentHex: "#3B82F6",
    corridor: "CSMT – Kalyan / Kasara",
  },
  HR: {
    id: "HR",
    name: "Harbour Line",
    shortName: "Harbour",
    accentHex: "#10B981",
    corridor: "CSMT – Panvel / Goregaon",
  },
  TH: {
    id: "TH",
    name: "Trans-Harbour Line",
    shortName: "Trans-Harbour",
    accentHex: "#F59E0B",
    corridor: "Thane – Vashi / Panvel",
  },
};

export const CROWD_LEVEL_META: Record<
  CrowdLevel,
  {
    label: string;
    shortCode: string;
    hex: string;
    description: string;
    maxDensityScore: number;
  }
> = {
  low: {
    label: "Low Crowd",
    shortCode: "LOW",
    hex: "#10B981",
    description: "Lighter visible doorway/platform density compared to adjacent coaches.",
    maxDensityScore: 30,
  },
  moderate: {
    label: "Moderate Crowd",
    shortCode: "MOD",
    hex: "#F59E0B",
    description: "Moderate visible doorway/platform queue; steady boarding flow.",
    maxDensityScore: 60,
  },
  high: {
    label: "High Crowd",
    shortCode: "HIGH",
    hex: "#F97316",
    description: "Dense visible doorway/platform crowd; consider lighter adjacent coaches.",
    maxDensityScore: 82,
  },
  severe: {
    label: "Severe Crowd",
    shortCode: "SEV",
    hex: "#EF4444",
    description: "Crush-load conditions; consider adjacent coaches or next train.",
    maxDensityScore: 100,
  },
  unknown: {
    label: "Unknown",
    shortCode: "UNK",
    hex: "#64748B",
    description: "Insufficient recent observations or low confidence.",
    maxDensityScore: 0,
  },
};

export const COACH_CATEGORY_META: Record<
  CoachCategory,
  { label: string; shortTag: string }
> = {
  general: { label: "General", shortTag: "GEN" },
  ladies: { label: "Ladies", shortTag: "LAD" },
  first_class: { label: "First Class", shortTag: "FC" },
  divyangjan: { label: "Divyangjan", shortTag: "DIV" },
  luggage: { label: "Luggage", shortTag: "LUG" },
};

export const MUMBAI_STATIONS: readonly StationMeta[] = [
  {
    code: "CCG",
    name: "Churchgate",
    nameMr: "चर्चगेट",
    lines: ["WR"],
    isInterchange: false,
    platforms: 4,
    lat: 18.9355,
    lng: 72.8272,
  },
  {
    code: "CSMT",
    name: "Chhatrapati Shivaji Maharaj Terminus",
    nameMr: "छत्रपती शिवाजी महाराज टर्मिनस",
    lines: ["CR", "HR"],
    isInterchange: true,
    platforms: 18,
    lat: 18.9398,
    lng: 72.8355,
  },
  {
    code: "DR",
    name: "Dadar",
    nameMr: "दादर",
    lines: ["WR", "CR"],
    isInterchange: true,
    platforms: 14,
    lat: 19.0178,
    lng: 72.8424,
  },
  {
    code: "BA",
    name: "Bandra",
    nameMr: "वांद्रे",
    lines: ["WR", "HR"],
    isInterchange: true,
    platforms: 7,
    lat: 19.0544,
    lng: 72.8402,
  },
  {
    code: "ADH",
    name: "Andheri",
    nameMr: "अंधेरी",
    lines: ["WR", "HR"],
    isInterchange: true,
    platforms: 9,
    lat: 19.1197,
    lng: 72.8464,
  },
  {
    code: "BVI",
    name: "Borivali",
    nameMr: "बोरिवली",
    lines: ["WR"],
    isInterchange: false,
    platforms: 10,
    lat: 19.229,
    lng: 72.8573,
  },
  {
    code: "CLA",
    name: "Kurla",
    nameMr: "कुर्ला",
    lines: ["CR", "HR"],
    isInterchange: true,
    platforms: 8,
    lat: 19.0652,
    lng: 72.8794,
  },
  {
    code: "GC",
    name: "Ghatkopar",
    nameMr: "घाटकोपर",
    lines: ["CR"],
    isInterchange: true,
    platforms: 4,
    lat: 19.0856,
    lng: 72.9082,
  },
  {
    code: "TNA",
    name: "Thane",
    nameMr: "ठाणे",
    lines: ["CR", "TH"],
    isInterchange: true,
    platforms: 10,
    lat: 19.186,
    lng: 72.9754,
  },
  {
    code: "VSH",
    name: "Vashi",
    nameMr: "वाशी",
    lines: ["HR", "TH"],
    isInterchange: true,
    platforms: 4,
    lat: 19.0637,
    lng: 72.9991,
  },
];

export const DESIGN_TOKENS = {
  colors: {
    midnight: "#070B14",
    deepNavy: "#101827",
    surface: "#172235",
    electricCyan: "#22D3EE",
    electricBlue: "#3B82F6",
    iceWhite: "#F8FAFC",
    crowdLow: "#10B981",
    crowdModerate: "#F59E0B",
    crowdHigh: "#F97316",
    crowdSevere: "#EF4444",
    crowdUnknown: "#64748B",
  },
  fonts: {
    display: "Space Grotesk",
    sans: "Inter",
    mono: "Geist Mono",
    devanagari: "Noto Sans Devanagari",
  },
  spacing: {
    1: "0.25rem", // 4px
    2: "0.5rem",  // 8px
    3: "0.75rem", // 12px
    4: "1rem",    // 16px
    5: "1.25rem", // 20px
    6: "1.5rem",  // 24px
    8: "2rem",    // 32px
    10: "2.5rem", // 40px
    12: "3rem",   // 48px
    16: "4rem",   // 64px
  },
  radii: {
    sm: "0.375rem", // 6px
    md: "0.5rem",   // 8px
    lg: "0.75rem",  // 12px
    xl: "1rem",     // 16px
    full: "9999px",
  },
  motion: {
    springSnappy: { stiffness: 420, damping: 32, mass: 0.8 },
    springGentle: { stiffness: 260, damping: 26, mass: 0.9 },
    durationFastMs: 150,
    durationBaseMs: 220,
    durationSlowMs: 360,
  },
} as const;

export function scoreToCrowdLevel(score: number | null | undefined): CrowdLevel {
  if (score === null || score === undefined || Number.isNaN(score) || score < 0) {
    return "unknown";
  }
  if (score <= CROWD_LEVEL_META.low.maxDensityScore) return "low";
  if (score <= CROWD_LEVEL_META.moderate.maxDensityScore) return "moderate";
  if (score <= CROWD_LEVEL_META.high.maxDensityScore) return "high";
  return "severe";
}

export {
  CORRIDOR_ROUTES,
  buildMumbaiRailGeoJson,
  getCoachConfiguration,
  getIllustrativeDepartures,
  getPlatformZones,
  type RailGeoJsonCollection,
  type RailGeoJsonFeature,
} from "./network-intelligence";
