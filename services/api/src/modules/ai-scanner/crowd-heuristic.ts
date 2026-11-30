import { scoreToCrowdLevel } from "@railpulse/constants";
import type {
  DetectedPersonBox,
  ScannerAnalysisResponse,
  ScannerQualityIssue,
} from "@railpulse/contracts";

export interface RekognitionLikeLabel {
  Name?: string | undefined;
  Confidence?: number | undefined;
  Instances?:
    | Array<{
        Confidence?: number | undefined;
        BoundingBox?:
          | {
              Left?: number | undefined;
              Top?: number | undefined;
              Width?: number | undefined;
              Height?: number | undefined;
            }
          | undefined;
      }>
    | undefined;
}

export interface HeuristicInput {
  scanId: string;
  coachNumber: number;
  labels: readonly RekognitionLikeLabel[];
  imageWidth: number;
  imageHeight: number;
  frameDeleted: boolean;
  isSampleDemo: boolean;
}

const HEURISTIC_DOC =
  "Visible doorway heuristic: densityScore = clamp(0..100, round(visiblePersonCount * 3.2 + boxCoveragePct * 0.45)). Does not represent calibrated full interior coach occupancy.";

const SCOPE_DISCLAIMER =
  "Visible doorway/platform passenger estimate only. Never represents complete interior coach occupancy. Zero facial recognition performed.";

export function extractValidPersonBoxes(
  labels: readonly RekognitionLikeLabel[],
): DetectedPersonBox[] {
  const personLabel = labels.find((l) => l.Name === "Person");
  if (!personLabel?.Instances) return [];

  const boxes: DetectedPersonBox[] = [];
  for (const inst of personLabel.Instances) {
    const bb = inst.BoundingBox;
    const conf = (inst.Confidence ?? 0) / 100;
    if (
      bb &&
      typeof bb.Left === "number" &&
      typeof bb.Top === "number" &&
      typeof bb.Width === "number" &&
      typeof bb.Height === "number" &&
      bb.Width > 0 &&
      bb.Height > 0 &&
      conf >= 0.55
    ) {
      boxes.push({
        left: Math.min(1, Math.max(0, bb.Left)),
        top: Math.min(1, Math.max(0, bb.Top)),
        width: Math.min(1, Math.max(0, bb.Width)),
        height: Math.min(1, Math.max(0, bb.Height)),
        confidence: Number(conf.toFixed(3)),
      });
    }
  }
  return boxes;
}

export function evaluateDoorwayCrowd(input: HeuristicInput): ScannerAnalysisResponse {
  const boxes = extractValidPersonBoxes(input.labels);
  const visiblePersonCount = boxes.length;

  const objectDetectionConfidence =
    boxes.length > 0
      ? Number(
          (boxes.reduce((sum, b) => sum + b.confidence, 0) / boxes.length).toFixed(3),
        )
      : 0;

  const issues: ScannerQualityIssue[] = [];
  const notes: string[] = [];

  if (input.imageWidth > 0 && input.imageHeight > 0 && (input.imageWidth < 320 || input.imageHeight < 240)) {
    issues.push("low_resolution");
    notes.push("Image resolution is below 320x240; small/distant passengers may be missed.");
  }

  const lowLightLabel = input.labels.find(
    (l) =>
      (l.Name === "Night" || l.Name === "Darkness" || l.Name === "Dim") &&
      (l.Confidence ?? 0) >= 60,
  );
  if (lowLightLabel) {
    issues.push("low_lighting");
    notes.push("Low-light conditions detected; doorway visibility may be reduced.");
  }

  const coverageSum = boxes.reduce((acc, b) => acc + b.width * b.height, 0);
  const coveragePct = Math.min(100, coverageSum * 100);

  if (visiblePersonCount >= 18 || coverageSum > 1.35) {
    issues.push("dense_occlusion");
    notes.push("Dense crowd occlusion detected; overlapping passengers may be undercounted.");
  }

  const hasTrainOrDoorContext = input.labels.some(
    (l) =>
      (l.Name === "Train" ||
        l.Name === "Railway" ||
        l.Name === "Subway" ||
        l.Name === "Door" ||
        l.Name === "Person" ||
        l.Name === "Crowd") &&
      (l.Confidence ?? 0) >= 55,
  );

  if (!hasTrainOrDoorContext || (visiblePersonCount === 0 && issues.includes("low_lighting"))) {
    issues.push("poor_framing");
    notes.push("Framing or visibility is insufficient to reliably observe a coach doorway.");
  }

  // Compute crowd-estimation confidence separately from object-detection confidence
  let crowdConfidence = visiblePersonCount > 0 ? objectDetectionConfidence : 0.35;
  if (issues.includes("dense_occlusion")) crowdConfidence -= 0.16;
  if (issues.includes("low_lighting")) crowdConfidence -= 0.22;
  if (issues.includes("low_resolution")) crowdConfidence -= 0.2;
  if (issues.includes("poor_framing")) crowdConfidence -= 0.35;
  crowdConfidence = Number(Math.max(0.1, Math.min(0.95, crowdConfidence)).toFixed(3));

  const inadequate =
    issues.includes("poor_framing") ||
    crowdConfidence < 0.45 ||
    (visiblePersonCount === 0 && issues.includes("low_resolution"));

  if (inadequate) {
    if (!issues.includes("insufficient_quality")) {
      issues.push("insufficient_quality");
    }
    notes.push("Evidence inadequate — returning Unknown crowd status instead of guessing.");
    return {
      scanId: input.scanId,
      coachNumber: input.coachNumber,
      visiblePersonCount,
      densityScore: null,
      crowdLevel: "unknown",
      objectDetectionConfidence,
      crowdEstimationConfidence: crowdConfidence,
      boundingBoxes: boxes,
      qualityAssessment: {
        status: "inadequate",
        issues,
        notes,
      },
      heuristicMethodology: HEURISTIC_DOC,
      scopeDisclaimer: SCOPE_DISCLAIMER,
      frameDeleted: input.frameDeleted,
      isSampleDemo: input.isSampleDemo,
      scannedAtIso: new Date().toISOString(),
    };
  }

  const densityScore = Math.min(
    100,
    Math.round(visiblePersonCount * 3.2 + coveragePct * 0.45),
  );

  return {
    scanId: input.scanId,
    coachNumber: input.coachNumber,
    visiblePersonCount,
    densityScore,
    crowdLevel: scoreToCrowdLevel(densityScore),
    objectDetectionConfidence,
    crowdEstimationConfidence: crowdConfidence,
    boundingBoxes: boxes,
    qualityAssessment: {
      status: issues.length > 0 ? "degraded" : "good",
      issues,
      notes,
    },
    heuristicMethodology: HEURISTIC_DOC,
    scopeDisclaimer: SCOPE_DISCLAIMER,
    frameDeleted: input.frameDeleted,
    isSampleDemo: input.isSampleDemo,
    scannedAtIso: new Date().toISOString(),
  };
}
