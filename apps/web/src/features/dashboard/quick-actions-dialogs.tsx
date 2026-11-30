"use client";

import { useState, type FormEvent } from "react";
import { Camera, MessageSquarePlus, ShieldCheck } from "lucide-react";
import { CROWD_LEVEL_META, type CrowdLevel, type RailwayLineId } from "@railpulse/constants";
import {
  ManualCrowdReportInputSchema,
  type AiScanResult,
} from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { FormField, Select, Textarea } from "@/components/ui/form-controls";
import { useToast } from "@/components/ui/toast";
import { MonoLabel, Text } from "@/components/ui/typography";
import type { DashboardQueryParams } from "@/features/demo/demo-adapter";
import {
  useAiScanMutation,
  useSubmitManualReportMutation,
} from "@/hooks/use-dashboard-data";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

const REPORTABLE_LEVELS: readonly Exclude<CrowdLevel, "unknown">[] = [
  "low",
  "moderate",
  "high",
  "severe",
];

export function QuickManualReportDialog({
  open,
  onClose,
  params,
  trainCode,
}: {
  open: boolean;
  onClose: () => void;
  params: DashboardQueryParams;
  trainCode: string;
}) {
  const { toast } = useToast();
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const mutation = useSubmitManualReportMutation(params);

  const [coachNumber, setCoachNumber] = useState<number>(8);
  const [crowdLevel, setCrowdLevel] = useState<Exclude<CrowdLevel, "unknown">>("moderate");
  const [note, setNote] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const parsed = ManualCrowdReportInputSchema.safeParse({
      line: params.line as RailwayLineId,
      stationCode: params.stationCode,
      trainCode,
      coachNumber,
      crowdLevel,
      ...(note.trim() ? { note: note.trim() } : {}),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? "Invalid report input.");
      return;
    }

    mutation.mutate(parsed.data, {
      onSuccess: () => {
        toast({
          title: useDemoAdapter ? "Demo report recorded" : "Crowd report submitted",
          description: `Coach ${coachNumber} marked as ${CROWD_LEVEL_META[crowdLevel].label}.`,
          variant: "success",
        });
        setNote("");
        onClose();
      },
      onError: (err) => {
        setValidationError(err instanceof Error ? err.message : "Failed to submit report.");
      },
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Quick Manual Crowd Report"
      description={
        useDemoAdapter
          ? `Demo Adapter mode (${params.stationCode}) — isolated from live commuter reports.`
          : `Report visible boarding conditions at ${params.stationCode}.`
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField label="Coach Number" htmlFor="report-coach">
          <Select
            id="report-coach"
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

        <div className="space-y-1.5">
          <MonoLabel>Observed Crowd Level</MonoLabel>
          <div className="grid grid-cols-2 gap-2">
            {REPORTABLE_LEVELS.map((level) => {
              const meta = CROWD_LEVEL_META[level];
              const active = crowdLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setCrowdLevel(level)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-10 cursor-pointer rounded-lg border px-3 text-left text-xs font-semibold transition-colors",
                    active
                      ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-text)"
                      : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                  )}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.hex }}
                      aria-hidden="true"
                    />
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <FormField
          label="Optional Doorway Note"
          htmlFor="report-note"
          hint="Max 160 characters. Do not include personal information."
          {...(validationError ? { error: validationError } : {})}
        >
          <Textarea
            id="report-note"
            maxLength={160}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., North doorway clear, standing room inside."
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={mutation.isPending}
            leftIcon={<MessageSquarePlus className="h-4 w-4" aria-hidden="true" />}
          >
            Submit Report
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function QuickAiScanDialog({
  open,
  onClose,
  params,
}: {
  open: boolean;
  onClose: () => void;
  params: DashboardQueryParams;
}) {
  const { toast } = useToast();
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const mutation = useAiScanMutation();
  const [coachNumber, setCoachNumber] = useState<number>(8);
  const [result, setResult] = useState<AiScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const handleRunScan = () => {
    setScanError(null);
    mutation.mutate(
      {
        line: params.line,
        stationCode: params.stationCode,
        coachNumber,
      },
      {
        onSuccess: (data) => {
          setResult(data);
          toast({
            title: data.isDemoData ? "Demo doorway scan complete" : "AI doorway scan complete",
            description: `Coach ${data.coachNumber}: ~${data.visiblePersonEstimate} visible passengers.`,
            variant: "info",
          });
        },
        onError: (err) => {
          setScanError(err instanceof Error ? err.message : "Scan failed.");
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Quick AI Doorway Scan"
      description={
        useDemoAdapter
          ? "Demo Adapter mode — simulates Amazon Rekognition doorway-only estimation."
          : "Estimate visible doorway passenger density via Amazon Rekognition."
      }
    >
      <div className="space-y-4">
        <FormField label="Target Coach" htmlFor="scan-coach">
          <Select
            id="scan-coach"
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

        <div className="flex items-start gap-2.5 rounded-lg border border-crowd-low/30 bg-crowd-low/10 p-3 text-xs text-(--rp-text-muted)">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-crowd-low" aria-hidden="true" />
          <p>
            Zero facial recognition. Uploaded frames stay private in S3, are deleted immediately
            after scoring, and only estimate visible doorway/platform passengers.
          </p>
        </div>

        {scanError && (
          <p role="alert" className="text-xs font-medium text-crowd-severe">
            {scanError}
          </p>
        )}

        {result && (
          <Panel className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <MonoLabel>DOORWAY ESTIMATE · C{result.coachNumber}</MonoLabel>
              <CrowdBadge level={result.crowdLevel} densityScore={result.densityScore} size="sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <MonoLabel className="block text-[10px]">VISIBLE COUNT</MonoLabel>
                <span className="font-mono text-lg font-bold tabular-nums">
                  ~{result.visiblePersonEstimate}
                </span>
              </div>
              <div>
                <MonoLabel className="block text-[10px]">CONFIDENCE</MonoLabel>
                <div className="mt-1">
                  <ConfidenceIndicator confidence={result.confidence} compact />
                </div>
              </div>
            </div>
            <Text variant="caption">{result.scopeNote}</Text>
          </Panel>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            onClick={handleRunScan}
            loading={mutation.isPending}
            leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
          >
            Run Doorway Scan
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
