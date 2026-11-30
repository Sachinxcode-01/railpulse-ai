import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Camera,
  Cloud,
  Compass,
  Cpu,
  Database,
  Eye,
  Lock,
  Radio,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { FaqSection } from "@/components/landing/faq-section";
import { HeroNetworkPanel } from "@/components/landing/hero-network-panel";
import { LandingFooter } from "@/components/landing/landing-footer";
import { LandingHeader } from "@/components/landing/landing-header";
import { PlatformHeatmapPreview } from "@/components/landing/platform-heatmap-preview";
import { RadarDemoSection } from "@/components/landing/radar-demo-section";
import { ScannerDemoSection } from "@/components/landing/scanner-demo-section";
import { ConfidenceIndicator } from "@/components/shared/confidence-indicator";
import { CrowdBadge } from "@/components/shared/crowd-badge";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { Card, Panel } from "@/components/ui/card";
import { Heading, MonoLabel, Text } from "@/components/ui/typography";

const PROBLEM_CARDS = [
  {
    title: "Uneven Coach Boarding",
    body: "Commuters naturally cluster near foot-over-bridges and staircases, leaving adjacent coaches comparatively lighter while doorway queues bottleneck.",
    icon: Users,
  },
  {
    title: "Last-Second Platform Uncertainty",
    body: "Without pre-arrival visibility, passengers have only seconds to judge where to stand along a 12-coach platform before the rake halts.",
    icon: Compass,
  },
  {
    title: "Accessible & Category Planning",
    body: "General, Ladies, First Class, and Divyangjan commuters need category-aware guidance rather than a single train-wide crowd guess.",
    icon: ShieldCheck,
  },
] as const;

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Platform Scan or Commuter Report",
    body: "Authorized platform frames or voluntary commuter observations capture doorway-level conditions at a station.",
    icon: Camera,
  },
  {
    step: "02",
    title: "Visible Doorway Scoring",
    body: "Amazon Rekognition counts anonymous visible persons near the doorway—never full interior occupancy and never faces.",
    icon: Eye,
  },
  {
    step: "03",
    title: "Time-Decayed Aggregation",
    body: "DynamoDB merges recent observations with decay weights so stale readings automatically lose confidence.",
    icon: Activity,
  },
  {
    step: "04",
    title: "12-Coach Boarding Guidance",
    body: "Commuters inspect all 12 coaches side-by-side with safety badges, confidence bars, and freshness status.",
    icon: Sparkles,
  },
] as const;

const AWS_STACK = [
  {
    service: "Amazon API Gateway & AWS Lambda",
    role: "Zod-validated TypeScript APIs for station snapshots, coach reports, and health telemetry.",
    icon: Cloud,
  },
  {
    service: "Amazon Rekognition",
    role: "Anonymous person-detection bounding boxes scoped strictly to visible doorway/platform frames.",
    icon: Cpu,
  },
  {
    service: "Amazon S3 (Private + Ephemeral)",
    role: "Encrypted private upload bucket with immediate post-processing deletion of scanner frames.",
    icon: Trash2,
  },
  {
    service: "Amazon DynamoDB",
    role: "Low-latency storage for time-decayed coach observations, station metadata, and line corridors.",
    icon: Database,
  },
] as const;

export default function LandingPage() {
  return (
          <div className="min-h-screen bg-(--rp-bg) text-(--rp-text)">
            {/* 1. Premium Responsive Navigation */}
            <LandingHeader />

          <main className="mx-auto max-w-7xl space-y-20 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
            {/* 2. Cinematic Interactive Hero & 3. Animated Mumbai Railway Network */}
            <section
              id="network"
              aria-label="Hero and Mumbai railway network visualization"
              className="grid items-center gap-10 lg:grid-cols-12"
            >
              <div className="space-y-6 lg:col-span-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-(--rp-accent)/35 bg-(--rp-accent-soft) px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-(--rp-accent)">
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>MUMBAI SUBURBAN CROWD INTELLIGENCE</span>
                  </div>

                  <Heading as="h1" size="display">
                    See the Crowd Before You Board.
                  </Heading>

                  <Text variant="muted" className="max-w-xl text-base sm:text-lg">
                    AI-powered crowd intelligence for smarter, safer and more informed railway journeys.
                  </Text>

                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/dashboard"
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-(--rp-accent) px-5 text-sm font-semibold text-(--rp-accent-foreground) shadow-(--rp-shadow-sm) transition-colors hover:bg-(--rp-accent-hover)"
                    >
                      <span>Explore Live Radar</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
              <a
                      href="#scanner-demo"
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-(--rp-border) bg-(--rp-surface) px-5 text-sm font-semibold text-(--rp-text) transition-colors hover:border-(--rp-accent)"
                    >
                    <Camera className="h-4 w-4 text-(--rp-accent)" aria-hidden="true" />
                    <span>Try AI Crowd Scanner</span>
                  </a>
                </div>

                <div className="flex flex-wrap items-center gap-4 border-t border-(--rp-border) pt-4 text-xs text-(--rp-text-muted)">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-crowd-low" aria-hidden="true" />
                    Zero facial recognition
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-(--rp-accent)" aria-hidden="true" />
                    Doorway-only estimation scope
                  </span>
                  <span className="font-mono text-(--rp-text-subtle)">WR · CR · HR · TH</span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <HeroNetworkPanel />
              </div>
          </section>

              {/* 4. Verified Problem & Social Impact */}
              <section id="impact" aria-label="Problem and social impact" className="space-y-6">
                <div className="max-w-2xl space-y-2">
                  <MonoLabel>COMMUTER CHALLENGE</MonoLabel>
                  <Heading as="h2" size="lg">
                    Designed for Everyday Suburban Boarding Reality
                  </Heading>
                  <Text variant="muted">
                    Mumbai suburban trains carry dense daily commuter flows across four major corridors.
                    RailPulse AI focuses on practical, honest pre-boarding clarity—without fabricated
                    metrics or overclaimed predictions.
                  </Text>
                </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    {PROBLEM_CARDS.map((card) => {
                      const Icon = card.icon;
                      return (
                        <Card key={card.title} variant="interactive" className="p-5">
                          <Icon className="h-5 w-5 text-(--rp-accent)" aria-hidden="true" />
                          <h3 className="mt-3 font-display text-base font-bold text-(--rp-text)">
                            {card.title}
                          </h3>
                          <Text variant="muted" className="mt-1.5 text-xs">
                            {card.body}
                          </Text>
                        </Card>
                      );
                    })}
                  </div>
              </section>

                {/* 5. Interactive 12-Coach Radar Demonstration */}
                <section id="radar-demo" aria-label="Interactive 12-coach radar demonstration" className="space-y-5">
                  <div className="max-w-2xl space-y-2">
                    <MonoLabel>INTERACTIVE DEMONSTRATION</MonoLabel>
                    <Heading as="h2" size="lg">
                      12-Coach Comparative Crowd Radar
                    </Heading>
                    <Text variant="muted">
                      Switch corridors and inspect individual coaches below. Every dataset in this preview
                      is clearly marked as isolated guest demonstration data.
                    </Text>
                  </div>

                  <RadarDemoSection />
                </section>

                {/* 6. AI Crowd Scanner Demonstration */}
                <section id="scanner-demo" aria-label="AI crowd scanner demonstration" className="space-y-5">
                  <ScannerDemoSection />
                </section>

                {/* 7. Platform Heatmap Preview & 8. Smart Coach Recommendation Preview */}
                <section id="heatmap-demo" aria-label="Platform heatmap and smart recommendations" className="space-y-6">
                  <PlatformHeatmapPreview />

                  <Card className="p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full border border-crowd-moderate/40 bg-crowd-moderate/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-moderate">
                            DEMONSTRATION PREVIEW
                          </span>
                          <MonoLabel>SMART COACH RECOMMENDATION</MonoLabel>
                        </div>
                        <Heading as="h3" size="md" className="mt-2">
                          Category-Aware Boarding Guidance
                        </Heading>
                      </div>
                      <FreshnessIndicator status="fresh" label="DEMO SNAPSHOT" />
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <Panel className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <MonoLabel>GENERAL · COACH 8</MonoLabel>
                          <CrowdBadge level="low" densityScore={24} size="sm" />
                        </div>
                        <Text variant="muted" className="text-xs">
                          Comparatively lighter than adjacent FOB-aligned Coaches 2 and 3.
                        </Text>
                        <ConfidenceIndicator confidence={0.89} compact />
                      </Panel>

                      <Panel className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <MonoLabel>LADIES · COACH 10</MonoLabel>
                          <CrowdBadge level="moderate" densityScore={46} size="sm" />
                        </div>
                        <Text variant="muted" className="text-xs">
                          Moderate doorway queue; standing space available inside.
                        </Text>
                        <ConfidenceIndicator confidence={0.81} compact />
                      </Panel>

                      <Panel className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <MonoLabel>FIRST CLASS · COACH 6</MonoLabel>
                          <CrowdBadge level="high" densityScore={74} size="sm" />
                        </div>
                        <Text variant="muted" className="text-xs">
                          Dense doorway cluster; consider Coach 9 First Class if available on rake.
                        </Text>
                        <ConfidenceIndicator confidence={0.76} compact />
                      </Panel>
                    </div>
                  </Card>
                </section>

                {/* 9. How RailPulse AI Works */}
                <section id="how-it-works" aria-label="How RailPulse AI works" className="space-y-6">
                  <div className="max-w-2xl space-y-2">
                    <MonoLabel>WORKFLOW PIPELINE</MonoLabel>
                    <Heading as="h2" size="lg">
                      How RailPulse AI Works
                    </Heading>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {HOW_IT_WORKS_STEPS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Card key={item.step} className="p-5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-(--rp-accent)">
                              STEP {item.step}
                            </span>
                            <Icon className="h-4 w-4 text-(--rp-text-muted)" aria-hidden="true" />
                          </div>
                          <h3 className="mt-3 font-display text-sm font-bold text-(--rp-text)">
                            {item.title}
                          </h3>
                          <Text variant="muted" className="mt-1.5 text-xs">
                            {item.body}
                          </Text>
                        </Card>
                      );
                    })}
                  </div>
                </section>

                {/* 10. AWS Technology Architecture */}
                <section id="architecture" aria-label="AWS technology architecture" className="space-y-6">
                  <div className="max-w-2xl space-y-2">
                    <MonoLabel>CLOUD ARCHITECTURE</MonoLabel>
                    <Heading as="h2" size="lg">
                      Built on Serverless AWS Infrastructure
                    </Heading>
                    <Text variant="muted">
                      Decoupled Next.js frontend, Zod-validated TypeScript Lambda services, ephemeral S3
                      frame processing, and AWS CDK infrastructure-as-code.
                    </Text>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {AWS_STACK.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Card key={item.service} className="flex items-start gap-4 p-5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-(--rp-accent)/30 bg-(--rp-accent-soft)">
                            <Icon className="h-5 w-5 text-(--rp-accent)" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="font-display text-sm font-bold text-(--rp-text)">
                              {item.service}
                            </h3>
                            <Text variant="muted" className="mt-1 text-xs">
                              {item.role}
                            </Text>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </section>

                {/* 11. Innovation & Differentiation + 12. Privacy & Passenger Safety */}
                <section
                  id="privacy"
                  aria-label="Innovation, privacy, and passenger safety"
                  className="grid gap-6 lg:grid-cols-2"
                >
                  <Card className="p-6">
                    <MonoLabel>INNOVATION &amp; DIFFERENTIATION</MonoLabel>
                    <Heading as="h3" size="md" className="mt-2">
                      Why Coach-Level Granularity Matters
                    </Heading>
                    <ul className="mt-4 space-y-3 text-xs leading-relaxed text-(--rp-text-muted)">
                      <li className="flex items-start gap-2.5">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-(--rp-accent)" aria-hidden="true" />
                        <span>
                          <strong className="text-(--rp-text)">12-Coach Resolution:</strong> Pinpoints
                          comparatively lighter coaches rather than labeling an entire train crowded.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Activity className="mt-0.5 h-4 w-4 shrink-0 text-(--rp-accent)" aria-hidden="true" />
                        <span>
                          <strong className="text-(--rp-text)">Confidence &amp; Freshness Transparency:</strong>{" "}
                          Every estimate displays signal reliability and observation age.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-(--rp-accent)" aria-hidden="true" />
                        <span>
                          <strong className="text-(--rp-text)">Strict Demo Isolation:</strong> Guest
                          simulation records are never mixed with genuine commuter reports.
                        </span>
                      </li>
                    </ul>
                  </Card>

                  <Card variant="accent" className="p-6">
                    <MonoLabel>PRIVACY &amp; PASSENGER SAFETY</MonoLabel>
                    <Heading as="h3" size="md" className="mt-2">
                      Privacy-By-Design Commitments
                    </Heading>
                    <ul className="mt-4 space-y-3 text-xs leading-relaxed text-(--rp-text-muted)">
                      <li className="flex items-start gap-2.5">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-crowd-low" aria-hidden="true" />
                        <span>
                          <strong className="text-(--rp-text)">Zero Facial Recognition:</strong> No
                          biometric matching, no face indexing, and no individual commuter tracking.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-crowd-low" aria-hidden="true" />
                        <span>
                          <strong className="text-(--rp-text)">Immediate Frame Deletion:</strong> Uploaded
                          doorway frames stay private in S3 and are deleted right after scoring.
                        </span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Eye className="mt-0.5 h-4 w-4 shrink-0 text-crowd-low" aria-hidden="true" />
                        <span>
                          <strong className="text-(--rp-text)">Honest Doorway Scope:</strong> Vision outputs
                          only estimate visible doorway/platform passengers, never full interior occupancy.
                        </span>
                      </li>
                    </ul>
                  </Card>
                </section>

                {/* 13. Frequently Asked Questions */}
                <section id="faq" aria-label="Frequently asked questions" className="space-y-5">
                  <div className="max-w-2xl space-y-2">
                    <MonoLabel>FAQ</MonoLabel>
                    <Heading as="h2" size="lg">
                      Frequently Asked Questions
                    </Heading>
                  </div>
                  <FaqSection />
                </section>

                {/* 14. Final Call-to-Action */}
                <section aria-label="Final call to action">
                  <Card className="flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
                    <div className="space-y-2">
                      <MonoLabel>READY TO EXPLORE</MonoLabel>
                      <Heading as="h2" size="lg">
                        Inspect the Live Radar or Guest Sandbox
                      </Heading>
                      <Text variant="muted" className="max-w-xl text-sm">
                        Navigate Mumbai corridors, test the 12-coach comparative radar, or inspect the
                        centralized RailPulse AI design system.
                      </Text>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Link
                        href="/dashboard"
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-(--rp-accent) px-5 text-sm font-semibold text-(--rp-accent-foreground) transition-colors hover:bg-(--rp-accent-hover)"
                      >
                        <span>Explore Live Radar</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/demo"
                        className="inline-flex min-h-11 items-center rounded-lg border border-(--rp-border) bg-(--rp-surface) px-5 text-sm font-semibold text-(--rp-text) transition-colors hover:border-(--rp-accent)"
                      >
                        Open Guest Demo
                      </Link>
                      <Link
                        href="/design-system"
                        className="inline-flex min-h-11 items-center rounded-lg border border-(--rp-border) bg-(--rp-bg-elevated) px-4 text-sm font-medium text-(--rp-text-muted) transition-colors hover:text-(--rp-text)"
                      >
                        Design System
                      </Link>
                    </div>
                  </Card>
                </section>
              </main>

              {/* 15. Professional Footer */}
              <LandingFooter />
            </div>
            );
}
