"use client";

import { useState } from "react";
import {
  Bell,
  ChevronDown,
  Info,
  Layers,
  Search,
  Sparkles,
  TrainFront,
} from "lucide-react";
import { CROWD_LEVEL_META, DESIGN_TOKENS, type CrowdLevel } from "@railpulse/constants";
import { StaggerGroup, StaggerItem } from "@/components/motion/primitives";
import { AppShell } from "@/components/navigation/app-shell";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Panel,
} from "@/components/ui/card";
import { Dialog, Drawer } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Checkbox,
  FormField,
  Input,
  Select,
  Switch,
  Textarea,
} from "@/components/ui/form-controls";
import { CoachRadarSkeleton, MetricCardSkeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Tabs, TabsList, TabsPanel, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";

const CROWD_LEVELS: readonly CrowdLevel[] = [
  "low",
  "moderate",
  "high",
  "severe",
  "unknown",
];

const COLOR_SWATCHES = [
  { name: "Midnight", hex: DESIGN_TOKENS.colors.midnight, role: "Dark canvas" },
  { name: "Deep Navy", hex: DESIGN_TOKENS.colors.deepNavy, role: "Elevated panel" },
  { name: "Surface", hex: DESIGN_TOKENS.colors.surface, role: "Control surface" },
  { name: "Electric Cyan", hex: DESIGN_TOKENS.colors.electricCyan, role: "Primary telemetry" },
  { name: "Electric Blue", hex: DESIGN_TOKENS.colors.electricBlue, role: "Central corridor" },
  { name: "Crowd Low", hex: DESIGN_TOKENS.colors.crowdLow, role: "Seats likely" },
  { name: "Crowd Moderate", hex: DESIGN_TOKENS.colors.crowdModerate, role: "Standing room" },
  { name: "Crowd High", hex: DESIGN_TOKENS.colors.crowdHigh, role: "Dense standing" },
  { name: "Crowd Severe", hex: DESIGN_TOKENS.colors.crowdSevere, role: "Crush-load" },
  { name: "Unknown", hex: DESIGN_TOKENS.colors.crowdUnknown, role: "Insufficient data" },
] as const;

export default function DesignSystemPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ladiesOnly, setLadiesOnly] = useState(true);
  const [liveRefresh, setLiveRefresh] = useState(true);
  const [stationQuery, setStationQuery] = useState("Dadar (DR)");
  const [corridor, setCorridor] = useState("WR");

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-(--rp-border) pb-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-(--rp-accent)/35 bg-(--rp-accent-soft) px-3 py-1 font-mono text-[11px] font-semibold text-(--rp-accent)">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>PHASE 02 · DESIGN SYSTEM</span>
            </div>
            <Heading as="h1" size="xl">
              RailPulse AI Design System
            </Heading>
            <Text variant="muted" className="max-w-2xl">
              Centralized midnight-navy and electric-cyan telemetry tokens, accessible primitives,
              safety-coded crowd indicators, and reduced-motion-safe interactions.
            </Text>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Bell className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() =>
                toast({
                  title: "Telemetry stream synchronized",
                  description: "Western Line coach estimates updated for Dadar (DR).",
                  variant: "success",
                })
              }
            >
              Trigger Toast
            </Button>
          </div>
        </div>

        {/* Interactive Tabs */}
        <Tabs defaultValue="tokens">
          <TabsList label="Design system sections">
            <TabsTrigger value="tokens">Tokens &amp; Type</TabsTrigger>
            <TabsTrigger value="controls">Buttons &amp; Forms</TabsTrigger>
            <TabsTrigger value="overlays">Overlays &amp; Feedback</TabsTrigger>
            <TabsTrigger value="telemetry">Rail Telemetry</TabsTrigger>
          </TabsList>

          {/* 1. Tokens & Typography */}
          <TabsPanel value="tokens" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Approved Color Palette</CardTitle>
                <CardDescription>
                  Midnight navy surfaces paired with electric cyan telemetry and 5-tier crowd safety
                  colors.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <StaggerGroup className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                  {COLOR_SWATCHES.map((swatch) => (
                    <StaggerItem key={swatch.name}>
                      <div className="overflow-hidden rounded-lg border border-(--rp-border) bg-(--rp-surface)">
                        <div
                          className="h-14 w-full"
                          style={{ backgroundColor: swatch.hex }}
                          aria-hidden="true"
                        />
                        <div className="p-2.5">
                          <p className="font-display text-xs font-semibold text-(--rp-text)">
                            {swatch.name}
                          </p>
                          <p className="font-mono text-[11px] text-(--rp-text-muted)">
                            {swatch.hex}
                          </p>
                          <p className="mt-0.5 text-[10px] text-(--rp-text-subtle)">
                            {swatch.role}
                          </p>
                        </div>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerGroup>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Typography Scale</CardTitle>
                  <CardDescription>
                    Space Grotesk display, Inter body, Geist Mono tabular metrics, and Noto Sans
                    Devanagari for Marathi station names.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1 border-b border-(--rp-border) pb-3">
                    <MonoLabel>DISPLAY / H1</MonoLabel>
                    <Heading as="h2" size="xl">
                      Dadar Interchange · PF 4
                    </Heading>
                  </div>
                  <div className="space-y-1 border-b border-(--rp-border) pb-3">
                    <MonoLabel>DEVANAGARI STATION LABEL</MonoLabel>
                    <Text variant="devanagari">
                      दादर (Dadar) · छत्रपती शिवाजी महाराज टर्मिनस (CSMT)
                    </Text>
                  </div>
                  <div className="space-y-1">
                    <MonoLabel>TABULAR MONO KPI</MonoLabel>
                    <div className="flex items-baseline gap-4">
                      <MonoLabel variant="kpi">12 Coaches</MonoLabel>
                      <MonoLabel variant="code">ETA 03m 45s</MonoLabel>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Spacing Scale (4px Base)</CardTitle>
                  <CardDescription>
                    Consistent token scale from 4px (--rp-space-1) to 64px (--rp-space-16).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {Object.entries(DESIGN_TOKENS.spacing).map(([token, value]) => (
                    <div key={token} className="flex items-center gap-3">
                      <span className="w-20 font-mono text-xs text-(--rp-text-muted)">
                        space-{token}
                      </span>
                      <div
                        className="h-3 rounded-xs bg-(--rp-accent)"
                        style={{ width: value }}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs tabular-nums text-(--rp-text-subtle)">
                        {value}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsPanel>

          {/* 2. Buttons & Form Controls */}
          <TabsPanel value="controls" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Accessible Buttons</CardTitle>
                <CardDescription>
                  Minimum 36px–44px touch targets, visible focus rings, press micro-interaction, and
                  loading state.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary Action</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
                  Cyan Outline
                </Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="primary" loading>
                  Syncing
                </Button>
                <Button variant="secondary" disabled>
                  Disabled
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Form Controls</CardTitle>
                <CardDescription>
                  Labeled inputs, selects, textareas, checkboxes, and accessible switches.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 md:grid-cols-2">
                <FormField label="Station Search" htmlFor="ds-station" hint="Code or station name">
                  <Input
                    id="ds-station"
                    value={stationQuery}
                    onChange={(e) => setStationQuery(e.target.value)}
                    leftIcon={<Search className="h-4 w-4" />}
                    placeholder="Search Mumbai station..."
                  />
                </FormField>

                <FormField label="Suburban Corridor" htmlFor="ds-corridor">
                  <Select
                    id="ds-corridor"
                    value={corridor}
                    onChange={(e) => setCorridor(e.target.value)}
                  >
                    <option value="WR">Western Line (Churchgate – Virar)</option>
                    <option value="CR">Central Line (CSMT – Kalyan)</option>
                    <option value="HR">Harbour Line (CSMT – Panvel)</option>
                    <option value="TH">Trans-Harbour Line (Thane – Vashi)</option>
                  </Select>
                </FormField>

                <FormField
                  label="Doorway Observation Note"
                  htmlFor="ds-note"
                  error="Demo validation example: keep notes concise."
                >
                  <Textarea
                    id="ds-note"
                    hasError
                    defaultValue="Platform 4 north end doorway clear."
                  />
                </FormField>

                <Panel className="space-y-4">
                  <Checkbox
                    checked={ladiesOnly}
                    onCheckedChange={setLadiesOnly}
                    label="Highlight Ladies & Divyangjan coaches"
                    description="Prioritize reserved coach categories in comparison hints."
                  />
                  <Switch
                    checked={liveRefresh}
                    onCheckedChange={setLiveRefresh}
                    label="Auto-refresh telemetry"
                    description="Poll station radar snapshots every 30 seconds."
                  />
                </Panel>
              </CardContent>
            </Card>
          </TabsPanel>

          {/* 3. Overlays & Feedback */}
          <TabsPanel value="overlays" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Dropdowns, Dialogs, Drawers, Tooltips &amp; Toasts</CardTitle>
                <CardDescription>
                  Full keyboard navigation (Escape, Arrow keys, Tab) with focus restoration.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <DropdownMenu>
                  <DropdownMenuTrigger className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-(--rp-border) bg-(--rp-surface) px-3.5 text-xs font-semibold text-(--rp-text) hover:border-(--rp-accent)">
                    <TrainFront className="h-4 w-4 text-(--rp-accent)" aria-hidden="true" />
                    <span>Train Actions</span>
                    <ChevronDown className="h-3.5 w-3.5 text-(--rp-text-muted)" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuLabel>Coach Radar Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() =>
                        toast({
                          title: "Pinned WR-90412",
                          description: "Train pinned to your commuter watch bar.",
                          variant: "info",
                        })
                      }
                    >
                      Pin Train to Watchlist
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() =>
                        toast({
                          title: "Warning demo",
                          description: "Observations are older than 10 minutes.",
                          variant: "warning",
                        })
                      }
                    >
                      Simulate Aging Alert
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                  Open Dialog
                </Button>

                <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                  Open Drawer
                </Button>

                <Tooltip content="Doorway/platform estimate only — never full interior occupancy.">
                  <Button variant="ghost" leftIcon={<Info className="h-4 w-4" />}>
                    Hover or Focus Tooltip
                  </Button>
                </Tooltip>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <EmptyState
                title="No commuter reports yet"
                description="Be the first commuter on Platform 4 to submit a doorway crowd observation for this rake."
                action={<Button size="sm">Submit Observation</Button>}
              />
              <ErrorState
                title="Rekognition pipeline throttled"
                description="Live camera-based doorway estimation is temporarily unavailable. Fallback to commuter reports."
                errorCode="REK_429"
                onRetry={() =>
                  toast({
                    title: "Retrying connection",
                    description: "Attempting to reconnect to telemetry stream.",
                    variant: "info",
                  })
                }
              />
            </div>

            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCardSkeleton />
                <MetricCardSkeleton />
                <MetricCardSkeleton />
              </div>
              <CoachRadarSkeleton />
            </div>
          </TabsPanel>

          {/* 4. Rail Telemetry Domain Indicators */}
          <TabsPanel value="telemetry" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Crowd Severity Badges</CardTitle>
                <CardDescription>
                  Always paired with icons and text codes — never color alone.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                {CROWD_LEVELS.map((level) => (
                  <CrowdBadge
                    key={level}
                    level={level}
                    {...(level !== "unknown"
                      ? { densityScore: CROWD_LEVEL_META[level].maxDensityScore - 5 }
                      : {})}
                  />
                ))}
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Confidence Indicators</CardTitle>
                  <CardDescription>
                    Communicates model and crowd-report reliability honestly.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ConfidenceIndicator confidence={0.91} sourceLabel="3 commuter reports" />
                  <ConfidenceIndicator confidence={0.68} sourceLabel="Doorway AI + 1 report" />
                  <ConfidenceIndicator confidence={0.42} sourceLabel="Single platform scan" />
                  <ConfidenceIndicator confidence={0.18} sourceLabel="Historical baseline" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Data Freshness Indicators</CardTitle>
                  <CardDescription>
                    Pulsing live dot automatically disables under prefers-reduced-motion.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <FreshnessIndicator status="live" updatedAt={new Date()} />
                  <FreshnessIndicator
                    status="fresh"
                    updatedAt={new Date(Date.now() - 3 * 60_000)}
                  />
                  <FreshnessIndicator
                    status="aging"
                    updatedAt={new Date(Date.now() - 9 * 60_000)}
                  />
                  <FreshnessIndicator
                    status="stale"
                    updatedAt={new Date(Date.now() - 25 * 60_000)}
                  />
                  <FreshnessIndicator status="offline" />
                </CardContent>
              </Card>
            </div>
          </TabsPanel>
        </Tabs>

        <Dialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          title="Methodology & AI Honesty Notice"
          description="How RailPulse AI estimates visible doorway crowd density."
          footer={
            <>
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setDialogOpen(false);
                  toast({ title: "Acknowledged", variant: "success" });
                }}
              >
                Acknowledge
              </Button>
            </>
          }
        >
          <Text variant="body-sm">
            Doorway/platform image estimates are processed privately and deleted immediately after
            scoring. They represent visible doorway congestion only and never complete interior
            coach occupancy.
          </Text>
        </Dialog>

        <Drawer
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title="Coach Inspector Drawer"
          description="Slide-over telemetry panel with keyboard Escape support."
          footer={
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Done
            </Button>
          }
        >
          <div className="space-y-4">
            <CrowdBadge level="low" densityScore={22} />
            <ConfidenceIndicator confidence={0.89} sourceLabel="Doorway AI + Commuter" />
            <FreshnessIndicator status="live" updatedAt={new Date()} />
            <Text variant="muted">
              Coach 8 (General) currently shows comparatively lighter doorway density at Dadar PF 4.
            </Text>
          </div>
        </Drawer>
      </div>
    </AppShell>
  );
}
