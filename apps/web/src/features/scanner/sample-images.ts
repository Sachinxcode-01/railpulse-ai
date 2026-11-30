import type { ScannerAnalysisResponse } from "@railpulse/contracts";

export interface AuthorizedSampleImage {
  id: string;
  label: string;
  coachNumber: number;
  description: string;
  previewSvgDataUrl: string;
  analysis: Omit<ScannerAnalysisResponse, "scannedAtIso">;
}

function makeDoorwaySvgUrl(accent: string, figureCount: number, darkBg: boolean): string {
  const bg = darkBg ? "#05070d" : "#101827";
  const opacity = darkBg ? "0.35" : "0.75";
  const figures = Array.from({ length: figureCount }, (_, idx) => {
    const x = 40 + (idx % 6) * 62;
    const y = 90 + Math.floor(idx / 6) * 28;
    return `<rect x="${x}" y="${y}" width="34" height="90" rx="8" fill="${accent}" fill-opacity="${opacity}"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 240"><rect width="460" height="240" fill="${bg}"/><rect x="36" y="24" width="388" height="216" rx="12" fill="none" stroke="#334155" stroke-dasharray="6 6" stroke-width="2"/>${figures}<text x="20" y="226" fill="#94A3B8" font-family="monospace" font-size="11">AUTHORIZED SAMPLE ILLUSTRATION</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const AUTHORIZED_SAMPLE_IMAGES: readonly AuthorizedSampleImage[] = [
  {
    id: "sample-clear",
    label: "Sample A: Clear Doorway",
    coachNumber: 8,
    description: "Good lighting, unobstructed doorway framing, 5 visible passengers.",
    previewSvgDataUrl: makeDoorwaySvgUrl("#10B981", 5, false),
    analysis: {
      scanId: "sample-clear-c8",
      coachNumber: 8,
      visiblePersonCount: 5,
      densityScore: 22,
      crowdLevel: "low",
      objectDetectionConfidence: 0.92,
      crowdEstimationConfidence: 0.89,
      boundingBoxes: [
        { left: 0.1, top: 0.36, width: 0.08, height: 0.38, confidence: 0.94 },
        { left: 0.24, top: 0.38, width: 0.08, height: 0.36, confidence: 0.91 },
        { left: 0.4, top: 0.35, width: 0.08, height: 0.4, confidence: 0.93 },
        { left: 0.56, top: 0.37, width: 0.08, height: 0.37, confidence: 0.9 },
        { left: 0.72, top: 0.36, width: 0.08, height: 0.38, confidence: 0.92 },
      ],
      qualityAssessment: {
        status: "good",
        issues: [],
        notes: ["Clear doorway framing and balanced lighting."],
      },
      heuristicMethodology:
        "Visible doorway heuristic: densityScore = clamp(0..100, round(visiblePersonCount * 3.2 + boxCoveragePct * 0.45)). Does not represent calibrated full interior coach occupancy.",
      scopeDisclaimer:
        "Authorized Sample Demo: Visible doorway/platform passenger estimate only. Never represents complete interior coach occupancy.",
      frameDeleted: true,
      isSampleDemo: true,
    },
  },
  {
    id: "sample-occlusion",
    label: "Sample B: Dense Occlusion",
    coachNumber: 2,
    description: "Heavy boarding cluster with overlapping bodies; crowd confidence penalized.",
    previewSvgDataUrl: makeDoorwaySvgUrl("#EF4444", 16, false),
    analysis: {
      scanId: "sample-occlusion-c2",
      coachNumber: 2,
      visiblePersonCount: 19,
      densityScore: 84,
      crowdLevel: "severe",
      objectDetectionConfidence: 0.86,
      crowdEstimationConfidence: 0.7,
      boundingBoxes: Array.from({ length: 12 }, (_, idx) => ({
        left: 0.08 + (idx % 6) * 0.14,
        top: 0.32 + Math.floor(idx / 6) * 0.14,
        width: 0.09,
        height: 0.36,
        confidence: 0.86,
      })),
      qualityAssessment: {
        status: "degraded",
        issues: ["dense_occlusion"],
        notes: [
          "Dense crowd occlusion detected; overlapping passengers may be undercounted.",
        ],
      },
      heuristicMethodology:
        "Visible doorway heuristic: densityScore = clamp(0..100, round(visiblePersonCount * 3.2 + boxCoveragePct * 0.45)). Does not represent calibrated full interior coach occupancy.",
      scopeDisclaimer:
        "Authorized Sample Demo: Visible doorway/platform passenger estimate only. Never represents complete interior coach occupancy.",
      frameDeleted: true,
      isSampleDemo: true,
    },
  },
  {
    id: "sample-unknown",
    label: "Sample C: Low-Light / Inadequate",
    coachNumber: 5,
    description: "Low lighting and poor doorway framing; returns Unknown instead of guessing.",
    previewSvgDataUrl: makeDoorwaySvgUrl("#64748B", 1, true),
    analysis: {
      scanId: "sample-unknown-c5",
      coachNumber: 5,
      visiblePersonCount: 0,
      densityScore: null,
      crowdLevel: "unknown",
      objectDetectionConfidence: 0,
      crowdEstimationConfidence: 0.18,
      boundingBoxes: [],
      qualityAssessment: {
        status: "inadequate",
        issues: ["low_lighting", "poor_framing", "insufficient_quality"],
        notes: [
          "Low-light conditions detected; doorway visibility may be reduced.",
          "Framing or visibility is insufficient to reliably observe a coach doorway.",
          "Evidence inadequate — returning Unknown crowd status instead of guessing.",
        ],
      },
      heuristicMethodology:
        "Visible doorway heuristic: densityScore = clamp(0..100, round(visiblePersonCount * 3.2 + boxCoveragePct * 0.45)). Does not represent calibrated full interior coach occupancy.",
      scopeDisclaimer:
        "Authorized Sample Demo: Visible doorway/platform passenger estimate only. Never represents complete interior coach occupancy.",
      frameDeleted: true,
      isSampleDemo: true,
    },
  },
];
