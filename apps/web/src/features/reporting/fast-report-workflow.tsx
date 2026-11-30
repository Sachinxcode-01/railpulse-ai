"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type FormEvent } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  FlaskConical,
  MessageSquarePlus,
  ShieldCheck,
} from "lucide-react";
import {
  CROWD_LEVEL_META,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  type CrowdLevel,
  type RailwayLineId,
} from "@railpulse/constants";
import {
  ManualCrowdReportInputSchema,
  type CommuterReportSummary,
} from "@railpulse/contracts";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-controls";
import { useToast } from "@/components/ui/toast";
import { MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { submitManualCrowdReport } from "@/services/dashboard-api";
import { useUiStore } from "@/stores/ui-store";

const LEVELS: readonly Exclude<CrowdLevel, "unknown">[] = [
  "low",
  "moderate",
  "high",
  "severe",
];

function toLocalDateTimeInput(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function FastReportWorkflow() {
  const { toast } = useToast();
  const selectedLine = useUiStore((s) => s.selectedLine);
  const setSelectedLine = useUiStore((s) => s.setSelectedLine);
  const selectedStationCode = useUiStore((s) => s.selectedStationCode);
  const setSelectedStationCode = useUiStore((s) => s.setSelectedStationCode);
  const useDemoAdapter = useUiStore((s) => s.useDemoAdapter);
  const setUseDemoAdapter = useUiStore((s) => s.setUseDemoAdapter);
  const isOffline = useUiStore((s) => s.isOffline);

  const [reportMode, setReportMode] = useState<"manual" | "ai_assisted">("manual");
  const [trainCode, setTrainCode] = useState("WR-90412 FAST");
  const [coachNumber, setCoachNumber] = useState(8);
  const [platformZone, setPlatformZone] = useState(8);
  const [crowdLevel, setCrowdLevel] = useState<Exclude<CrowdLevel, "unknown">>("low");
  const [observedAtLocal, setObservedAtLocal] = useState(() => toLocalDateTimeInput());
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedReport, setSubmittedReport] = useState<CommuterReportSummary | null>(null);

  const sessionIdRef = useRef(`sess-${Math.random().toString(36).slice(2, 12)}`);

  const stationsForLine = useMemo(
    () => MUMBAI_STATIONS.filter((s) => s.lines.includes(selectedLine)),
    [selectedLine],
  );
  const activeStation =
    stationsForLine.find((s) => s.code === selectedStationCode) ?? stationsForLine[0]!;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedReport(null);

    const parsedDate = new Date(observedAtLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMsg("Please provide a valid observation timestamp.");
      return;
    }

    const parsed = ManualCrowdReportInputSchema.safeParse({
      line: selectedLine,
      stationCode: activeStation.code,
      trainCode: trainCode.trim(),
      coachNumber,
      platformZone,
      crowdLevel,
      reportMode,
      observedAtIso: parsedDate.toISOString(),
      sessionId: sessionIdRef.current,
      isSimulated: useDemoAdapter,
      ...(reportMode === "ai_assisted" ? { imageQualityScore: 0.86 } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Invalid crowd report input.");
      return;
    }

    if (isOffline && !useDemoAdapter) {
      setErrorMsg(
        "You are currently offline. Offline reports are never auto-uploaded without explicit confirmation and timestamp validation once connectivity is restored.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitManualCrowdReport(parsed.data, { useDemoAdapter });
      setSubmittedReport(created);
      setNote("");
      toast({
        title: useDemoAdapter ? "Simulated report logged (Demo)" : "Crowd report accepted",
        description: `Coach ${coachNumber} · Zone ${platformZone} marked ${CROWD_LEVEL_META[crowdLevel].label}.`,
        variant: "success",
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode & Isolation Banner */}
      <Card variant={useDemoAdapter ? "accent" : "elevated"} className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            {useDemoAdapter ? (
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-crowd-moderate" aria-hidden="true" />
            ) : (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-crowd-low" aria-hidden="true" />
            )}
            <div>
              <span className="font-semibold text-(--rp-text)">
                {useDemoAdapter
                  ? "Simulated Demo Adapter Active — Isolated from genuine commuter observations"
                  : "Genuine Commuter Reporting Mode (AWS API Gateway + DynamoDB)"}
              </span>
              <p className="mt-0.5 text-(--rp-text-muted)">
                {useDemoAdapter
                  ? "Demo submissions are tagged demo_simulation and never affect live crowd snapshots."
                  : "Individual observations are deduplicated via Idempotency-Key and aggregated with time-decay."}
              </p>
            </div>
          </div>

          <Button
            variant={useDemoAdapter ? "primary" : "secondary"}
            size="sm"
            onClick={() => setUseDemoAdapter(!useDemoAdapter)}
            leftIcon={<FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {useDemoAdapter ? "Demo Adapter: ON" : "Enable Demo Adapter"}
          </Button>
        </div>
      </Card>

      <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>1. Journey &amp; Report Source</CardTitle>
            <CardDescription>
              Select line, station, train, coach, platform zone, and observation time.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Report mode">
              <button
                type="button"
                onClick={() => setReportMode("manual")}
                aria-pressed={reportMode === "manual"}
                className={cn(
                  "min-h-10 cursor-pointer rounded-lg border px-3.5 text-xs font-semibold transition-colors",
                  reportMode === "manual"
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                )}
              >
                Manual Classification
              </button>
              <button
                type="button"
                onClick={() => setReportMode("ai_assisted")}
                aria-pressed={reportMode === "ai_assisted"}
                className={cn(
                  "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors",
                  reportMode === "ai_assisted"
                    ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                    : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                )}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>AI-Assisted Report</span>
              </button>
              <Link
                href="/scanner"
                className="inline-flex min-h-10 items-center rounded-lg border border-(--rp-border) bg-(--rp-bg-elevated) px-3 text-xs font-medium text-(--rp-text-muted) hover:text-(--rp-text)"
              >
                Open Photo Scanner →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Railway Line" htmlFor="rep-line">
                <Select
                  id="rep-line"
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

              <FormField label="Station" htmlFor="rep-station">
                <Select
                  id="rep-station"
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

              <FormField label="Train Service" htmlFor="rep-train">
                <Input
                  id="rep-train"
                  value={trainCode}
                  onChange={(e) => setTrainCode(e.target.value)}
                  placeholder="e.g., WR-90412 FAST"
                />
              </FormField>

              <FormField label="Observation Timestamp" htmlFor="rep-time">
                <Input
                  id="rep-time"
                  type="datetime-local"
                  value={observedAtLocal}
                  onChange={(e) => setObservedAtLocal(e.target.value)}
                  leftIcon={<Clock className="h-4 w-4" />}
                />
              </FormField>

              <FormField label="Coach Number" htmlFor="rep-coach">
                <Select
                  id="rep-coach"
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

              <FormField label="Platform Zone" htmlFor="rep-zone">
                <Select
                  id="rep-zone"
                  value={platformZone}
                  onChange={(e) => setPlatformZone(Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((num) => (
                    <option key={num} value={num}>
                      Zone {num}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>2. Classification &amp; Confirm</CardTitle>
            <CardDescription>
              Tap the observed crowd level and confirm your submission.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Crowd classification">
              {LEVELS.map((level) => {
                const meta = CROWD_LEVEL_META[level];
                const active = crowdLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setCrowdLevel(level)}
                    aria-pressed={active}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-3 text-left text-xs font-semibold transition-colors",
                      active
                        ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-text)"
                        : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                    )}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.hex }}
                      aria-hidden="true"
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            <FormField
              label="Optional Doorway Note"
              htmlFor="rep-note"
              {...(errorMsg ? { error: errorMsg } : {})}
            >
              <Textarea
                id="rep-note"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional doorway observation..."
              />
            </FormField>

            <Button
              type="submit"
              className="w-full"
              loading={submitting}
              leftIcon={<MessageSquarePlus className="h-4 w-4" aria-hidden="true" />}
            >
              Confirm &amp; Submit Report
            </Button>

            {submittedReport && (
              <Panel className="space-y-2 border-crowd-low/40 bg-crowd-low/10">
                <div className="flex items-center gap-2 text-xs font-semibold text-crowd-low">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Report Confirmed ({submittedReport.reportId})</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CrowdBadge level={submittedReport.crowdLevel} size="sm" />
                  <ConfidenceIndicator confidence={submittedReport.confidence} compact />
                </div>
                <Text variant="caption">
                  Source: <MonoLabel variant="code">{submittedReport.source}</MonoLabel>
                </Text>
              </Panel>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
