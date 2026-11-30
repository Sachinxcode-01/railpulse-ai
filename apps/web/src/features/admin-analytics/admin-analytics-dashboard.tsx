"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Check,
  Cpu,
  FlaskConical,
  Flag,
  Lock,
  ShieldAlert,
  X,
} from "lucide-react";
import { CROWD_LEVEL_META } from "@railpulse/constants";
import type {
  AdminAnalyticsOverview,
  AdminAnalyticsRange,
  AdminDataScope,
  ModerationAction,
} from "@railpulse/contracts";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Panel } from "@/components/ui/card";
import { FormField, Select } from "@/components/ui/form-controls";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import {
  fetchAdminAnalytics,
  getCrowdBarColor,
  submitModerationAction,
} from "@/services/admin-analytics-api";
import { useAuthStore } from "@/stores/auth-store";

export function AdminAnalyticsDashboard() {
  const { session, hydrated, hydrate } = useAuthStore();
  const [range, setRange] = useState<AdminAnalyticsRange>("7d");
  const [dataScope, setDataScope] = useState<AdminDataScope>("real_only");
  const [previewSimulated, setPreviewSimulated] = useState(false);

  const [overview, setOverview] = useState<AdminAnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const isAdmin = session?.user.role === "administrator";
  const canLoad = previewSimulated || isAdmin;

  useEffect(() => {
    if (!hydrated || !canLoad) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setErrorMessage(null);
      try {
        const res = await fetchAdminAnalytics({
          range,
          dataScope: previewSimulated ? "demonstration_only" : dataScope,
          ...(session?.idToken ? { token: session.idToken } : {}),
          previewSimulated,
        });
        if (!cancelled) {
          setOverview(res);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(err instanceof Error ? err.message : "Failed to load admin analytics.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [hydrated, canLoad, range, dataScope, previewSimulated, session?.idToken]);

  async function handleModeration(reportId: string, action: ModerationAction) {
    setModerationNotice(null);
    if (previewSimulated || !session?.idToken) {
      setOverview((prev) => {
        if (!prev) return prev;
        const nextStatus =
          action === "approve" ? "approved" : action === "flag" ? "flagged" : "dismissed";
        return {
          ...prev,
          moderationQueue: prev.moderationQueue.map((r) =>
            r.reportId === reportId ? { ...r, moderationStatus: nextStatus } : r,
          ),
          recentAuditLogs: [
            {
              auditId: `demo-aud-${Date.now()}`,
              reportId,
              action,
              previousStatus: "pending",
              newStatus: nextStatus,
              reason: `Demo preview ${action} action`,
              moderatorSub: "demo-preview",
              moderatorEmail: "demo-preview@railpulse.local",
              timestampIso: new Date().toISOString(),
            },
            ...prev.recentAuditLogs,
          ],
        };
      });
      setModerationNotice(`Simulated ${action} recorded in preview audit trail.`);
      return;
    }

    try {
      const record = await submitModerationAction(
        {
          reportId,
          action,
          reason: `Admin ${action} via Operations Analytics`,
        },
        session.idToken,
      );
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              moderationQueue: prev.moderationQueue.map((r) =>
                r.reportId === reportId ? { ...r, moderationStatus: record.newStatus } : r,
              ),
              recentAuditLogs: [record, ...prev.recentAuditLogs],
            }
          : prev,
      );
      setModerationNotice(`Moderation action "${action}" logged to audit trail.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Moderation failed.");
    }
  }

  if (!hydrated) {
    return (
      <Panel className="py-10 text-center text-xs text-(--rp-text-muted)">
        Verifying administrator session...
      </Panel>
    );
  }

  if (!canLoad) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-crowd-severe/40 bg-crowd-severe/10">
              <Lock className="h-5 w-5 text-crowd-severe" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <MonoLabel>RESTRICTED ADMINISTRATION</MonoLabel>
              <Heading as="h1" size="lg">
                Administrator Authorization Required
              </Heading>
              <Text variant="muted" className="text-sm">
                Every `/v1/admin/*` endpoint enforces Amazon Cognito JWT verification and
                `Administrator` group membership on the backend. Sign in with an Administrator
                account—or inspect the isolated simulated preview below.
              </Text>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/auth"
                  className="inline-flex min-h-10 items-center rounded-lg bg-(--rp-accent) px-4 text-xs font-semibold text-(--rp-accent-foreground) hover:bg-(--rp-accent-hover)"
                >
                  Sign In at /auth
                </Link>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewSimulated(true)}
                  className="cursor-pointer gap-1.5"
                >
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Inspect Simulated Preview</span>
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const lats = overview?.stationOverview.map((s) => s.lat) ?? [18.93, 19.23];
  const lngs = overview?.stationOverview.map((s) => s.lng) ?? [72.82, 73.0];
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <MonoLabel>PHASE 15 · OPERATIONS ANALYTICS</MonoLabel>
            <span
              className={cn(
                "rounded border px-2 py-0.5 font-mono text-[10px] font-semibold",
                overview?.isDemoData
                  ? "border-crowd-moderate/45 bg-crowd-moderate/12 text-crowd-moderate"
                  : "border-crowd-low/45 bg-crowd-low/12 text-crowd-low",
              )}
            >
              {overview?.isDemoData ? "ISOLATED DEMONSTRATION DATA" : "REAL OBSERVATIONS ONLY"}
            </span>
          </div>
          <Heading as="h1" size="xl">
            Railway Crowd Analytics &amp; Moderation
          </Heading>
          <Text variant="muted" className="text-sm">
            Operational station congestion, corridor trends, AI scan quality, data freshness, and
            moderated audit logs.
          </Text>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <FormField label="Date Range" htmlFor="admin-range" className="w-32">
            <Select
              id="admin-range"
              value={range}
              onChange={(e) => setRange(e.target.value as AdminAnalyticsRange)}
            >
              <option value="24h">Last 24h</option>
              <option value="7d">Last 7d</option>
              <option value="30d">Last 30d</option>
              <option value="all">All Time</option>
            </Select>
          </FormField>

          {isAdmin && (
            <FormField label="Data Scope" htmlFor="admin-scope" className="w-44">
              <Select
                id="admin-scope"
                value={dataScope}
                onChange={(e) => setDataScope(e.target.value as AdminDataScope)}
              >
                <option value="real_only">Real Observations</option>
                <option value="demonstration_only">Demo Dataset (Isolated)</option>
              </Select>
            </FormField>
          )}

          {previewSimulated && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewSimulated(false)}
              className="cursor-pointer"
            >
              Exit Preview
            </Button>
          )}
        </div>
      </div>

      {/* Authority Disclaimer */}
      <Panel className="flex items-start gap-2.5 border-(--rp-accent)/30 bg-(--rp-accent-soft) text-xs">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-(--rp-accent)" aria-hidden="true" />
        <p className="text-(--rp-text-muted)">
          {overview?.authorityDisclaimer ??
            "Prototype Operations Analytics — Never implies endorsement or access by actual railway authorities."}
        </p>
      </Panel>

      {moderationNotice && (
        <Panel className="border-crowd-low/40 bg-crowd-low/10 text-xs text-crowd-low">
          {moderationNotice}
        </Panel>
      )}

      {errorMessage ? (
        <ErrorState title="Unable to load analytics" description={errorMessage} />
      ) : loading && !overview ? (
        <Panel className="py-10 text-center text-xs text-(--rp-text-muted)">
          Loading operational analytics...
        </Panel>
      ) : overview ? (
        <>
          {/* KPI Summary Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <MonoLabel>REPORT ACTIVITY</MonoLabel>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-(--rp-text)">
                {overview.isDemoData
                  ? overview.reportActivity.totalSimulatedExcluded
                  : overview.reportActivity.totalRealReports}
              </div>
              <p className="mt-1 text-xs text-(--rp-text-muted)">
                Manual: {overview.reportActivity.manualReports} · AI:{" "}
                {overview.reportActivity.aiAssistedReports} · Excluded Sim:{" "}
                {overview.reportActivity.totalSimulatedExcluded}
              </p>
            </Card>

            <Card className="p-4">
              <MonoLabel>AI SCAN STATISTICS</MonoLabel>
              <div className="mt-2 flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-(--rp-text)">
                <Cpu className="h-5 w-5 text-(--rp-accent)" aria-hidden="true" />
                <span>{overview.aiScanStats.totalAiScans}</span>
              </div>
              <p className="mt-1 text-xs text-(--rp-text-muted)">
                Avg Quality:{" "}
                {overview.aiScanStats.averageImageQuality === null
                  ? "N/A"
                  : `${Math.round(overview.aiScanStats.averageImageQuality * 100)}%`}{" "}
                · Low Quality: {overview.aiScanStats.lowQualityScansCount}
              </p>
            </Card>

            <Card className="p-4">
              <MonoLabel>DATA FRESHNESS</MonoLabel>
              <div className="mt-2 flex flex-wrap gap-2 font-mono text-xs">
                <span className="text-crowd-low">Fresh: {overview.freshnessSummary.fresh}</span>
                <span className="text-crowd-moderate">Aging: {overview.freshnessSummary.aging}</span>
                <span className="text-crowd-high">Stale: {overview.freshnessSummary.stale}</span>
                <span className="text-(--rp-text-subtle)">
                  Offline: {overview.freshnessSummary.offline}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-(--rp-text-muted)">
                Across {overview.stationOverview.length} monitored stations
              </p>
            </Card>

            <Card className="p-4">
              <MonoLabel>MODERATION &amp; CONFIDENCE</MonoLabel>
              <div className="mt-2 flex items-center gap-2 font-display text-2xl font-bold tabular-nums text-(--rp-text)">
                <AlertTriangle className="h-5 w-5 text-crowd-moderate" aria-hidden="true" />
                <span>{overview.lowConfidenceObservations.length}</span>
              </div>
              <p className="mt-1 text-xs text-(--rp-text-muted)">
                Low-confidence items · Pending queue:{" "}
                {overview.reportActivity.pendingModerationCount}
              </p>
            </Card>
          </div>

          {/* Geographic Station Map + Time-Period Trends */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle>Geographic Station Congestion Map</CardTitle>
                <CardDescription>
                  Mumbai suburban station coordinates colored by aggregated doorway density.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="rounded-xl border border-(--rp-border) bg-midnight p-3 text-ice-white">
                  <svg viewBox="0 0 420 260" className="h-auto w-full" role="img">
                    {overview.stationOverview.map((st) => {
                      const x =
                        45 +
                        ((st.lng - minLng) / Math.max(0.01, maxLng - minLng)) * 330;
                      const y =
                        230 -
                        ((st.lat - minLat) / Math.max(0.01, maxLat - minLat)) * 195;
                      const fill = CROWD_LEVEL_META[st.crowdLevel].hex;
                      return (
                        <g key={st.stationCode}>
                          <circle
                            cx={x}
                            cy={y}
                            r={st.observationCount > 0 ? 8 : 5}
                            fill={fill}
                            fillOpacity={0.85}
                            stroke="#F8FAFC"
                            strokeWidth={1.5}
                          />
                          <text
                            x={x + 11}
                            y={y + 4}
                            fill="#F8FAFC"
                            fontSize={10}
                            fontFamily="monospace"
                          >
                            {st.stationCode}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </CardContent>
            </Card>

            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-(--rp-accent)" aria-hidden="true" />
                  <span>Crowd Trends by Time Period</span>
                </CardTitle>
                <CardDescription>
                  Average density score across IST commuter windows.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 p-0">
                {overview.timePeriodTrends.map((t) => {
                  const pct = t.averageDensityScore ?? 0;
                  return (
                    <div key={t.period} className="space-y-1">
                      <div className="flex justify-between font-mono text-xs">
                        <span className="text-(--rp-text)">{t.label}</span>
                        <span className="text-(--rp-text-muted)">
                          {t.averageDensityScore === null ? "No data" : `${t.averageDensityScore}/100`}{" "}
                          ({t.observationCount} obs)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-(--rp-surface)">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: getCrowdBarColor(t.averageDensityScore),
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Route-Level Conditions + 12-Coach Utilization */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle>Route-Level Crowd Conditions</CardTitle>
                <CardDescription>Corridor summary across WR, CR, HR, and TH.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 p-0">
                {overview.routeConditions.map((route) => (
                  <Panel key={route.line} className="flex items-center justify-between gap-3 p-3">
                    <div>
                      <p className="font-mono text-xs font-bold text-(--rp-text)">
                        {route.line} · {route.lineName}
                      </p>
                      <p className="text-[11px] text-(--rp-text-muted)">
                        {route.observationCount} obs · Peak:{" "}
                        {route.peakStationCode ?? "N/A"}
                      </p>
                    </div>
                    <CrowdBadge
                      level={route.crowdLevel}
                      {...(route.averageDensityScore !== null
                        ? { densityScore: route.averageDensityScore }
                        : {})}
                      size="sm"
                    />
                  </Panel>
                ))}
              </CardContent>
            </Card>

            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-(--rp-accent)" aria-hidden="true" />
                  <span>12-Coach Utilization Estimates</span>
                </CardTitle>
                <CardDescription>Average estimated doorway density by coach slot.</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
                  {overview.coachUtilization.map((coach) => {
                    const heightPct = coach.averageDensityScore ?? 10;
                    return (
                      <div key={coach.coachNumber} className="flex flex-col items-center gap-1.5">
                        <div className="flex h-28 w-full items-end overflow-hidden rounded bg-(--rp-surface) p-0.5">
                          <div
                            className="w-full rounded-sm transition-all"
                            style={{
                              height: `${heightPct}%`,
                              backgroundColor: getCrowdBarColor(coach.averageDensityScore),
                            }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-(--rp-text-muted)">
                          C{coach.coachNumber}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Station Congestion Data Table */}
          <Card className="p-5">
            <CardHeader className="p-0 pb-3">
              <CardTitle>Station Congestion &amp; Freshness Table</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-(--rp-border) font-mono text-[11px] text-(--rp-text-subtle)">
                  <tr>
                    <th className="py-2 pr-3">Station</th>
                    <th className="py-2 pr-3">Lines</th>
                    <th className="py-2 pr-3">Crowd</th>
                    <th className="py-2 pr-3">Obs</th>
                    <th className="py-2 pr-3">Confidence</th>
                    <th className="py-2">Freshness</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-(--rp-border)">
                  {overview.stationOverview.map((st) => (
                    <tr key={st.stationCode}>
                      <td className="py-2.5 pr-3 font-semibold text-(--rp-text)">
                        {st.stationName} ({st.stationCode})
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-(--rp-text-muted)">
                        {st.lines.join(", ")}
                      </td>
                      <td className="py-2.5 pr-3">
                        <CrowdBadge
                          level={st.crowdLevel}
                          {...(st.averageDensityScore !== null
                            ? { densityScore: st.averageDensityScore }
                            : {})}
                          size="sm"
                        />
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{st.observationCount}</td>
                      <td className="py-2.5 pr-3 font-mono">
                        {Math.round(st.averageConfidence * 100)}%
                      </td>
                      <td className="py-2.5">
                        <FreshnessIndicator
                          status={st.freshnessStatus}
                          label={st.freshnessStatus.toUpperCase()}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Report Moderation & Audit Log */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle>Report Moderation Queue</CardTitle>
                <CardDescription>
                  Approve, flag, or dismiss reports with immutable audit logging.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 p-0">
                {overview.moderationQueue.length === 0 ? (
                  <EmptyState
                    title="No reports in current scope"
                    description="Switch date range or submit observations to populate the moderation queue."
                  />
                ) : (
                  overview.moderationQueue.map((rep) => (
                    <Panel key={rep.reportId} className="space-y-2 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-(--rp-text)">
                          {rep.stationCode} · {rep.line} · C{rep.coachNumber}
                        </span>
                        <span className="rounded border border-(--rp-border) px-2 py-0.5 font-mono text-[10px] uppercase text-(--rp-text-muted)">
                          {rep.moderationStatus}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] text-(--rp-text-muted)">
                        Confidence: {Math.round(rep.confidence * 100)}% · Source: {rep.source}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleModeration(rep.reportId, "approve")}
                          className="h-8 cursor-pointer gap-1 text-crowd-low"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleModeration(rep.reportId, "flag")}
                          className="h-8 cursor-pointer gap-1 text-crowd-moderate"
                        >
                          <Flag className="h-3 w-3" aria-hidden="true" />
                          <span>Flag</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleModeration(rep.reportId, "dismiss")}
                          className="h-8 cursor-pointer gap-1 text-crowd-severe"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          <span>Dismiss</span>
                        </Button>
                      </div>
                    </Panel>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="p-5">
              <CardHeader className="p-0 pb-3">
                <CardTitle>Moderation Audit Log</CardTitle>
                <CardDescription>
                  Verified administrator moderation actions recorded with subject and timestamp.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 p-0">
                {overview.recentAuditLogs.length === 0 ? (
                  <EmptyState
                    title="No moderation actions recorded"
                    description="Moderation actions taken on reports appear here with moderator metadata."
                  />
                ) : (
                  overview.recentAuditLogs.map((log) => (
                    <Panel key={log.auditId} className="space-y-1 p-3 text-xs">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-bold uppercase text-(--rp-accent)">
                          {log.action} ({log.previousStatus} → {log.newStatus})
                        </span>
                        <span className="text-(--rp-text-subtle)">{log.reportId}</span>
                      </div>
                      <p className="text-(--rp-text-muted)">{log.reason}</p>
                      <p className="font-mono text-[10px] text-(--rp-text-subtle)">
                        Moderator: {log.moderatorEmail}
                      </p>
                    </Panel>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
