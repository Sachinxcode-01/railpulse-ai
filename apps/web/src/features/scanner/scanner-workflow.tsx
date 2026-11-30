"use client";

import { useCallback, useId, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FlaskConical,
  ImagePlus,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type RailwayLineId,
} from "@railpulse/constants";
import type { ScannerAnalysisResponse } from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { FormField, Select } from "@/components/ui/form-controls";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { MonoLabel, Text } from "@/components/ui/typography";
import { AUTHORIZED_SAMPLE_IMAGES } from "@/features/scanner/sample-images";
import { cn } from "@/lib/utils";
import { uploadAndAnalyzeDoorwayImage } from "@/services/scanner-api";
import { useUiStore } from "@/stores/ui-store";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png"]);

export function ScannerWorkflow() {
  const { toast } = useToast();
  const selectedLine = useUiStore((s) => s.selectedLine);
  const setSelectedLine = useUiStore((s) => s.setSelectedLine);
  const selectedStationCode = useUiStore((s) => s.selectedStationCode);
  const setSelectedStationCode = useUiStore((s) => s.setSelectedStationCode);

  const [coachNumber, setCoachNumber] = useState<number>(8);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [phase, setPhase] = useState<"idle" | "uploading" | "analyzing" | "done" | "error">("idle");
  const [awsError, setAwsError] = useState<{ code: string; message: string } | null>(null);
  const [analysis, setAnalysis] = useState<ScannerAnalysisResponse | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const sessionIdRef = useRef<string>(`sess-${Math.random().toString(36).slice(2, 12)}`);
  const uploadInputId = useId();
  const cameraInputId = useId();

  const stationsForLine = useMemo(
    () => MUMBAI_STATIONS.filter((s) => s.lines.includes(selectedLine)),
    [selectedLine],
  );
  const activeStation =
    stationsForLine.find((s) => s.code === selectedStationCode) ?? stationsForLine[0]!;

  const handleFileSelected = useCallback((file: File | null) => {
    setValidationError(null);
    setAwsError(null);
    setAnalysis(null);
    setConfirmed(false);
    setPhase("idle");
    setUploadProgress(0);

    if (!file) return;
    if (!ACCEPTED_TYPES.has(file.type)) {
      setValidationError("Only JPEG and PNG images are supported.");
      return;
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      setValidationError("Image must be between 1 byte and 5 MB.");
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelected(e.target.files?.[0] ?? null);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelected(e.dataTransfer.files?.[0] ?? null);
  };

  const handleRunAwsAnalysis = async () => {
    if (!selectedFile) {
      setValidationError("Select or capture a JPEG/PNG doorway image first.");
      return;
    }

    setAwsError(null);
    setConfirmed(false);
    setPhase("uploading");
    setUploadProgress(5);

    try {
      const result = await uploadAndAnalyzeDoorwayImage({
        file: selectedFile,
        sessionId: sessionIdRef.current,
        line: selectedLine,
        stationCode: activeStation.code,
        coachNumber,
        onProgress: (pct) => {
          setUploadProgress(pct);
          if (pct >= 100) setPhase("analyzing");
        },
      });
      setAnalysis(result);
      setPhase("done");
      toast({
        title: "Doorway analysis complete",
        description: `Coach ${result.coachNumber}: ${result.visiblePersonCount} visible passengers.`,
        variant: result.crowdLevel === "unknown" ? "warning" : "success",
      });
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err && typeof err.code === "string"
          ? err.code
          : "SCANNER_ERROR";
      const message =
        err instanceof Error ? err.message : "Failed to analyze image with AWS Rekognition.";
      setAwsError({ code, message });
      setPhase("error");
    }
  };

  const handleRunSampleDemo = (sampleId: string) => {
    const sample = AUTHORIZED_SAMPLE_IMAGES.find((s) => s.id === sampleId);
    if (!sample) return;
    setSelectedFile(null);
    setValidationError(null);
    setAwsError(null);
    setConfirmed(false);
    setCoachNumber(sample.analysis.coachNumber);
    setPreviewUrl(sample.previewSvgDataUrl);
    setUploadProgress(100);
    setAnalysis({
      ...sample.analysis,
      scannedAtIso: new Date().toISOString(),
    });
    setPhase("done");
  };

  return (
    <div className="space-y-6">
      {/* Safe Reporting Instructions */}
      <Card variant="accent" className="p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-crowd-low" aria-hidden="true" />
          <div className="space-y-1.5">
            <h2 className="font-display text-sm font-bold text-(--rp-text)">
              Safe &amp; Privacy-First Reporting Guidelines
            </h2>
            <ul className="grid gap-1 text-xs text-(--rp-text-muted) sm:grid-cols-2">
              <li>• Always stand behind the yellow platform safety line.</li>
              <li>• Never lean over the platform edge or board while capturing.</li>
              <li>• Zero facial recognition or identity matching is performed.</li>
              <li>• Temporary S3 frames are stripped of metadata and deleted after analysis.</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Station & Coach Context */}
      <Card className="grid gap-4 p-4 sm:grid-cols-3">
        <FormField label="Railway Line" htmlFor="scanner-line">
          <Select
            id="scanner-line"
            value={selectedLine}
            onChange={(e) => setSelectedLine(e.target.value as RailwayLineId)}
          >
            {(["WR", "CR", "HR", "TH"] as const).map((id) => (
              <option key={id} value={id}>
                {RAILWAY_LINES[id].name} ({id})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Station" htmlFor="scanner-station">
          <Select
            id="scanner-station"
            value={activeStation.code}
            onChange={(e) => setSelectedStationCode(e.target.value)}
          >
            {stationsForLine.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code})
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Coach Number" htmlFor="scanner-coach">
          <Select
            id="scanner-coach"
            value={coachNumber}
            onChange={(e) => setCoachNumber(Number(e.target.value))}
          >
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
              <option key={num} value={num}>
                Coach {num}
              </option>
            ))}
          </Select>
        </FormField>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload & Camera Capture */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Capture or Upload Doorway Image</CardTitle>
            <CardDescription>
              JPEG or PNG up to 5 MB. Metadata (EXIF/GPS) is stripped server-side before analysis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                isDragging
                  ? "border-(--rp-accent) bg-(--rp-accent-soft)"
                  : "border-(--rp-border-strong) bg-(--rp-surface)/50",
              )}
            >
              <ImagePlus className="h-8 w-8 text-(--rp-accent)" aria-hidden="true" />
              <p className="mt-3 text-xs font-medium text-(--rp-text)">
                Drag and drop a doorway photo here, or choose an option below
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <label
                  htmlFor={cameraInputId}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg bg-(--rp-accent) px-4 text-xs font-semibold text-(--rp-accent-foreground) hover:bg-(--rp-accent-hover)"
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  <span>Capture Camera</span>
                  <input
                    id={cameraInputId}
                    type="file"
                    accept="image/jpeg,image/png"
                    capture="environment"
                    onChange={onInputChange}
                    className="sr-only"
                  />
                </label>

                <label
                  htmlFor={uploadInputId}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-(--rp-border) bg-(--rp-bg-elevated) px-4 text-xs font-semibold text-(--rp-text) hover:border-(--rp-accent)"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Upload Image</span>
                  <input
                    id={uploadInputId}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={onInputChange}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {validationError && (
              <p role="alert" className="text-xs font-medium text-crowd-severe">
                {validationError}
              </p>
            )}

            {(phase === "uploading" || phase === "analyzing") && (
              <div className="space-y-2 rounded-lg border border-(--rp-border) bg-(--rp-surface) p-3.5">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-(--rp-accent)">
                    {phase === "uploading"
                      ? `Uploading to private S3 (${uploadProgress}%)...`
                      : "Running Amazon Rekognition DetectLabels..."}
                  </span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-(--rp-bg)">
                  <div
                    className="h-full rounded-full bg-(--rp-accent) transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-(--rp-text-muted)">
                {selectedFile
                  ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                  : "No user file selected"}
              </span>
              <Button
                onClick={() => void handleRunAwsAnalysis()}
                disabled={!selectedFile || phase === "uploading" || phase === "analyzing"}
                loading={phase === "uploading" || phase === "analyzing"}
                leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
              >
                Analyze with AWS AI
              </Button>
            </div>

            {/* Authorized Sample Images */}
            <div className="space-y-2 border-t border-(--rp-border) pt-4">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-3.5 w-3.5 text-crowd-moderate" aria-hidden="true" />
                <MonoLabel>AUTHORIZED SAMPLE IMAGE DEMONSTRATIONS</MonoLabel>
              </div>
              <div className="flex flex-wrap gap-2">
                {AUTHORIZED_SAMPLE_IMAGES.map((sample) => (
                  <Button
                    key={sample.id}
                    variant="secondary"
                    size="sm"
                    onClick={() => handleRunSampleDemo(sample.id)}
                  >
                    {sample.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Image Preview + Bounding Box Overlay + Results */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>Preview &amp; AI Analysis</CardTitle>
              {analysis?.isSampleDemo && (
                <span className="rounded-full border border-crowd-moderate/40 bg-crowd-moderate/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-moderate">
                  AUTHORIZED SAMPLE DEMO
                </span>
              )}
            </div>
            <CardDescription>
              Detected-person bounding boxes and dual confidence metrics.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Image + Bounding Box Overlay */}
            <div className="relative overflow-hidden rounded-xl border border-(--rp-border) bg-midnight">
              {previewUrl ? (
                <div className="relative">
                  <img
                    src={previewUrl}
                    alt="Doorway preview for crowd analysis"
                    className="max-h-64 w-full object-contain"
                  />
                  {analysis && analysis.boundingBoxes.length > 0 && (
                    <div
                      className="pointer-events-none absolute inset-0"
                      aria-label={`${analysis.boundingBoxes.length} detected person bounding boxes`}
                    >
                      {analysis.boundingBoxes.map((box, idx) => (
                        <div
                          key={idx}
                          className="absolute rounded border-2 border-electric-cyan bg-electric-cyan/10"
                          style={{
                            left: `${box.left * 100}%`,
                            top: `${box.top * 100}%`,
                            width: `${box.width * 100}%`,
                            height: `${box.height * 100}%`,
                          }}
                        >
                          <span className="block bg-electric-cyan px-1 font-mono text-[9px] font-bold text-midnight">
                            {Math.round(box.confidence * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex h-48 items-center justify-center text-xs text-slate-400">
                  Select an image or authorized sample to preview doorway detection.
                </div>
              )}
            </div>

            {/* Real AWS Error State (never silently fabricated) */}
            {awsError && (
              <ErrorState
                title="AWS AI Scanner Unavailable"
                description={awsError.message}
                errorCode={awsError.code}
                onRetry={() => void handleRunAwsAnalysis()}
              />
            )}

            {/* Structured Analysis Output */}
            {analysis && (
              <Panel className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <MonoLabel>
                    COACH {analysis.coachNumber} · {analysis.visiblePersonCount} VISIBLE PERSONS
                  </MonoLabel>
                  <CrowdBadge
                    level={analysis.crowdLevel}
                    {...(analysis.densityScore !== null
                      ? { densityScore: analysis.densityScore }
                      : {})}
                  />
                </div>

                {/* Dual Confidence Breakdown */}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <MonoLabel className="mb-1 block text-[10px]">
                      OBJECT-DETECTION CONFIDENCE
                    </MonoLabel>
                    <ConfidenceIndicator confidence={analysis.objectDetectionConfidence} />
                  </div>
                  <div>
                    <MonoLabel className="mb-1 block text-[10px]">
                      CROWD-ESTIMATION CONFIDENCE
                    </MonoLabel>
                    <ConfidenceIndicator confidence={analysis.crowdEstimationConfidence} />
                  </div>
                </div>

                {/* Quality Assessment */}
                {analysis.qualityAssessment.notes.length > 0 && (
                  <div className="rounded-lg border border-(--rp-border) bg-(--rp-bg-elevated) p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-(--rp-text)">
                      <AlertTriangle
                        className="h-3.5 w-3.5 text-crowd-moderate"
                        aria-hidden="true"
                      />
                      <span>Quality Assessment: {analysis.qualityAssessment.status.toUpperCase()}</span>
                    </div>
                    <ul className="mt-1.5 space-y-1 text-(--rp-text-muted)">
                      {analysis.qualityAssessment.notes.map((n) => (
                        <li key={n}>• {n}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-1 text-[11px] text-(--rp-text-muted)">
                  <p className="inline-flex items-center gap-1.5">
                    <Lock className="h-3 w-3 text-crowd-low" aria-hidden="true" />
                    <Trash2 className="h-3 w-3 text-crowd-low" aria-hidden="true" />
                    <span>
                      Temporary S3 frame deleted: {analysis.frameDeleted ? "Yes" : "Pending lifecycle"}
                    </span>
                  </p>
                  <Text variant="caption">{analysis.scopeDisclaimer}</Text>
                </div>

                {/* Report Confirmation */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--rp-border) pt-3">
                  {confirmed ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-crowd-low">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Observation confirmed for {activeStation.code} · Coach {analysis.coachNumber}
                    </span>
                  ) : (
                    <>
                      <span className="text-xs text-(--rp-text-muted)">
                        Confirm this visible doorway observation?
                      </span>
                      <Button
                        size="sm"
                        disabled={analysis.crowdLevel === "unknown"}
                        onClick={() => {
                          setConfirmed(true);
                          toast({
                            title: analysis.isSampleDemo
                              ? "Sample observation confirmed"
                              : "Observation confirmed",
                            description: `Coach ${analysis.coachNumber} logged (${analysis.crowdLevel}).`,
                            variant: "success",
                          });
                        }}
                      >
                        Confirm Report
                      </Button>
                    </>
                  )}
                </div>
              </Panel>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
