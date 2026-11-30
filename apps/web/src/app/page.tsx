import Image from "next/image";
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
import {
  AnimatedLineDraw,
  CountUpNumber,
  InteractiveSurface,
  KineticHeadline,
  ParallaxHeroMedia,
  RevealOnScroll,
  ScrollProgressBar,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/primitives";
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
    tag: "PLATFORM BOTTLENECK",
  },
  {
    title: "Last-Second Platform Uncertainty",
    body: "Without pre-arrival visibility, passengers have only seconds to judge where to stand along a 12-coach platform before the rake halts.",
    icon: Compass,
    tag: "PRE-ARRIVAL CLARITY",
  },
  {
    title: "Accessible & Category Planning",
    body: "General, Ladies, First Class, and Divyangjan commuters need category-aware guidance rather than a single train-wide crowd guess.",
    icon: ShieldCheck,
    tag: "CATEGORY GUIDANCE",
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
    tag: "SERVERLESS API",
    role: "Zod-validated TypeScript APIs for station snapshots, coach reports, and health telemetry.",
    icon: Cloud,
  },
  {
    service: "Amazon Rekognition",
    tag: "COMPUTER VISION",
    role: "Anonymous person-detection bounding boxes scoped strictly to visible doorway/platform frames.",
    icon: Cpu,
  },
  {
    service: "Amazon S3 (Private + Ephemeral)",
    tag: "ZERO RETENTION",
    role: "Encrypted private upload bucket with immediate post-processing deletion of scanner frames.",
    icon: Trash2,
  },
  {
    service: "Amazon DynamoDB",
    tag: "TIME-DECAYED STORE",
    role: "Low-latency storage for time-decayed coach observations, station metadata, and line corridors.",
    icon: Database,
  },
] as const;

const HERO_KPIS = [
  { value: 12, suffix: "-Coach", label: "Granular Rake Resolution" },
  { value: 4, suffix: " Lines", label: "WR · CR · HR · TH" },
  { value: 0, suffix: " Faces", label: "Zero Biometric Retention" },
  { value: 30, suffix: "s", label: "Live Radar Refresh" },
] as const;

const CORRIDOR_STRIP = [
  { code: "WR", name: "Western Line", color: "bg-electric-cyan" },
  { code: "CR", name: "Central Line", color: "bg-electric-blue" },
  { code: "HR", name: "Harbour Line", color: "bg-crowd-low" },
  { code: "TH", name: "Trans-Harbour", color: "bg-crowd-moderate" },
] as const;

export default function LandingPage() {
  return (
      <div className="min-h-screen bg-(--rp-bg) text-(--rp-text)">
        <ScrollProgressBar />

        {/* 1. Premium Responsive Glassmorphic Navigation */}
        <LandingHeader />

          {/* 2. Full-Bleed Cinematic Hero with Background Image, Parallax & Kinetic Choreography */}
          <section
            id="network"
            aria-label="Hero and Mumbai railway network visualization"
            className="relative overflow-hidden border-b border-(--rp-border) bg-midnight text-ice-white"
          >
            <ParallaxHeroMedia className="pointer-events-none absolute inset-0">
              <Image
                src="/images/hero-railpulse.jpg"
                alt="Twilight view of a modern Mumbai suburban railway platform with electric cyan and blue train light trails"
                fill
                priority
                sizes="100vw"
                className="object-cover object-center opacity-70"
              />
            </ParallaxHeroMedia>

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-midnight/95 via-midnight/80 to-midnight/50"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-midnight via-transparent to-midnight/60"
            />
            <div
              aria-hidden="true"
              className="rp-grid-bg pointer-events-none absolute inset-0 opacity-40"
            />

            {/* Single Focal Ambient Radar Scanline Sweep */}
            <div
              aria-hidden="true"
              className="rp-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-transparent via-electric-cyan/10 to-transparent"
            />

                  {/* Ambient Glow Orbs */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 -left-24 h-80 w-80 rounded-full bg-electric-cyan/15 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 -bottom-24 h-96 w-96 rounded-full bg-electric-blue/15 blur-3xl"
                  />

                  <div className="relative mx-auto max-w-7xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16 sm:pb-14 lg:px-8 lg:pt-20 lg:pb-16">
                    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
                      <div className="space-y-6 lg:col-span-6">
                        <RevealOnScroll>
                          <div className="inline-flex items-center gap-2.5 rounded-full border border-electric-cyan/35 bg-midnight/75 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-electric-cyan backdrop-blur-md">
                            <span className="relative flex h-2 w-2" aria-hidden="true">
                              <span className="rp-pulse-ring absolute inline-flex h-full w-full rounded-full bg-electric-cyan" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-electric-cyan" />
                            </span>
                            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>MUMBAI SUBURBAN CROWD INTELLIGENCE</span>
                          </div>
                        </RevealOnScroll>

                        <KineticHeadline
                          text="See the Crowd"
                          accentText="Before You Board."
                          className="font-display text-4xl font-bold tracking-tight text-ice-white leading-[1.06] sm:text-5xl lg:text-[3.5rem]"
                        />

                        <StaggerGroup className="space-y-6">
                          <StaggerItem>
                            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                              AI-powered crowd intelligence for smarter, safer, and more informed Mumbai
                              suburban railway journeys—with coach-by-coach clarity.
                            </p>
                          </StaggerItem>

                        <StaggerItem>
                          <div className="flex flex-wrap gap-3 pt-1">
                            <Link
                              href="/dashboard"
                              className="group inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-electric-cyan px-6 text-sm font-semibold text-midnight shadow-[0_0_24px_rgba(34,211,238,0.35)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-cyan-300 hover:shadow-[0_0_32px_rgba(34,211,238,0.5)]"
                            >
                              <span>Explore Live Radar</span>
                              <ArrowRight
                                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                                aria-hidden="true"
                              />
                            </Link>
                            <a
                              href="#scanner-demo"
                              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-deep-navy/75 px-6 text-sm font-semibold text-ice-white backdrop-blur-md transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-electric-cyan/60 hover:bg-surface/85"
                            >
                              <Camera className="h-4 w-4 text-electric-cyan" aria-hidden="true" />
                              <span>Try AI Crowd Scanner</span>
                            </a>
                          </div>
                        </StaggerItem>

                      <StaggerItem>
                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-xs text-slate-300">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="h-4 w-4 text-crowd-low" aria-hidden="true" />
                            Zero facial recognition
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Eye className="h-4 w-4 text-electric-cyan" aria-hidden="true" />
                            Doorway-only estimation scope
                          </span>
                          <span className="font-mono text-slate-400">WR · CR · HR · TH</span>
                        </div>
                      </StaggerItem>
                    </StaggerGroup>
                  </div>

                  {/* 3. Animated Mumbai Railway Network Panel */}
                  <RevealOnScroll delay={0.14} className="lg:col-span-6">
                    <div className="relative">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1 rounded-3xl bg-linear-to-r from-electric-cyan/25 via-electric-blue/20 to-electric-cyan/25 blur-lg"
                      />
                      <div className="relative rounded-2xl border border-white/15 bg-midnight/80 p-1 shadow-2xl backdrop-blur-xl">
                        <HeroNetworkPanel />
                      </div>
                  </div>
                </RevealOnScroll>
              </div>

                  {/* Glassmorphic Telemetry KPI Bento Strip */}
                  <StaggerGroup className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {HERO_KPIS.map((kpi) => (
                      <StaggerItem key={kpi.label}>
                        <SpotlightCard className="rounded-xl border border-white/12 bg-deep-navy/60 px-4 py-3.5 backdrop-blur-md transition-colors duration-200 hover:border-electric-cyan/40">
                          <div className="font-display text-xl font-bold tracking-tight text-ice-white sm:text-2xl">
                            <CountUpNumber value={kpi.value} suffix={kpi.suffix} />
                          </div>
                          <p className="mt-0.5 font-mono text-[11px] text-slate-400">{kpi.label}</p>
                        </SpotlightCard>
                      </StaggerItem>
                    ))}
                  </StaggerGroup>

                {/* Corridor Telemetry Strip */}
                <RevealOnScroll delay={0.2} className="mt-6 border-t border-white/10 pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Supported Corridors
                    </span>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      {CORRIDOR_STRIP.map((corridor) => (
                        <span
                          key={corridor.code}
                          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-deep-navy/70 px-3 py-1 font-mono text-[11px] text-slate-200 backdrop-blur-sm"
                        >
                          <span className={`h-2 w-2 rounded-full ${corridor.color}`} aria-hidden="true" />
                          <span className="font-semibold text-ice-white">{corridor.code}</span>
                          <span className="hidden text-slate-400 sm:inline">· {corridor.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </RevealOnScroll>
            </div>
          </section>

            <main className="mx-auto max-w-7xl space-y-24 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
              {/* 4. Verified Problem & Social Impact — Spotlight Bento Grid */}
              <section id="impact" aria-label="Problem and social impact" className="space-y-8">
                <RevealOnScroll className="max-w-2xl space-y-2">
                  <MonoLabel>COMMUTER CHALLENGE</MonoLabel>
                  <Heading as="h2" size="lg">
                    Designed for Everyday Suburban Boarding Reality
                  </Heading>
                  <Text variant="muted">
                    Mumbai suburban trains carry dense daily commuter flows across four major corridors.
                    RailPulse AI focuses on practical, honest pre-boarding clarity—without fabricated
                    metrics or overclaimed predictions.
                  </Text>
                </RevealOnScroll>

              <StaggerGroup onScroll className="grid gap-5 md:grid-cols-3">
                {PROBLEM_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <StaggerItem key={card.title}>
                      <InteractiveSurface className="h-full">
                        <SpotlightCard className="h-full rounded-xl">
                          <Card variant="interactive" className="h-full p-6">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-(--rp-accent)/25 bg-(--rp-accent-soft)">
                                <Icon className="h-5 w-5 text-(--rp-accent)" aria-hidden="true" />
                              </div>
                              <span className="font-mono text-[10px] font-semibold tracking-wider text-(--rp-text-subtle)">
                                {card.tag}
                              </span>
                            </div>
                            <h3 className="mt-4 font-display text-base font-bold text-(--rp-text)">
                              {card.title}
                            </h3>
                            <Text variant="muted" className="mt-2 text-xs leading-relaxed">
                              {card.body}
                            </Text>
                          </Card>
                        </SpotlightCard>
                      </InteractiveSurface>
                    </StaggerItem>
                  );
                })}
              </StaggerGroup>
          </section>

          {/* 5. Interactive 12-Coach Radar Demonstration */}
          <section
            id="radar-demo"
            aria-label="Interactive 12-coach radar demonstration"
            className="space-y-6"
          >
            <RevealOnScroll className="max-w-2xl space-y-2">
              <MonoLabel>INTERACTIVE DEMONSTRATION</MonoLabel>
              <Heading as="h2" size="lg">
                12-Coach Comparative Crowd Radar
              </Heading>
              <Text variant="muted">
                Switch corridors and inspect individual coaches below. Every dataset in this preview is
                clearly marked as isolated guest demonstration data.
              </Text>
            </RevealOnScroll>

              <RevealOnScroll delay={0.08}>
                <RadarDemoSection />
              </RevealOnScroll>
            </section>

                {/* 6. AI Crowd Scanner Demonstration */}
                <section id="scanner-demo" aria-label="AI crowd scanner demonstration" className="space-y-5">
                  <RevealOnScroll>
                    <ScannerDemoSection />
                  </RevealOnScroll>
                </section>

                  {/* 7. Platform Heatmap Preview & 8. Smart Coach Recommendation Preview */}
                  <section
                    id="heatmap-demo"
                    aria-label="Platform heatmap and smart recommendations"
                    className="space-y-6"
                  >
                    <RevealOnScroll>
                      <PlatformHeatmapPreview />
                    </RevealOnScroll>

                    <RevealOnScroll delay={0.08}>
                      <Card className="p-5 sm:p-6">
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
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

                <StaggerGroup onScroll className="grid gap-4 md:grid-cols-3">
                  <StaggerItem>
                    <InteractiveSurface className="h-full">
                      <SpotlightCard className="h-full rounded-lg">
                        <Panel className="h-full space-y-2.5 transition-colors hover:border-(--rp-accent)/50">
                          <div className="flex items-center justify-between">
                            <MonoLabel>GENERAL · COACH 8</MonoLabel>
                            <CrowdBadge level="low" densityScore={24} size="sm" />
                          </div>
                          <Text variant="muted" className="text-xs">
                            Comparatively lighter than adjacent FOB-aligned Coaches 2 and 3.
                          </Text>
                          <ConfidenceIndicator confidence={0.89} compact />
                        </Panel>
                      </SpotlightCard>
                    </InteractiveSurface>
                  </StaggerItem>

                    <StaggerItem>
                      <InteractiveSurface className="h-full">
                        <SpotlightCard className="h-full rounded-lg">
                          <Panel className="h-full space-y-2.5 transition-colors hover:border-(--rp-accent)/50">
                            <div className="flex items-center justify-between">
                              <MonoLabel>LADIES · COACH 10</MonoLabel>
                              <CrowdBadge level="moderate" densityScore={46} size="sm" />
                            </div>
                            <Text variant="muted" className="text-xs">
                              Moderate doorway queue; standing space available inside.
                            </Text>
                            <ConfidenceIndicator confidence={0.81} compact />
                          </Panel>
                        </SpotlightCard>
                      </InteractiveSurface>
                    </StaggerItem>

                  <StaggerItem>
                    <InteractiveSurface className="h-full">
                      <SpotlightCard className="h-full rounded-lg">
                        <Panel className="h-full space-y-2.5 transition-colors hover:border-(--rp-accent)/50">
                          <div className="flex items-center justify-between">
                            <MonoLabel>FIRST CLASS · COACH 6</MonoLabel>
                            <CrowdBadge level="high" densityScore={74} size="sm" />
                          </div>
                          <Text variant="muted" className="text-xs">
                            Dense doorway cluster; consider Coach 9 First Class if available on rake.
                          </Text>
                          <ConfidenceIndicator confidence={0.76} compact />
                        </Panel>
                      </SpotlightCard>
                    </InteractiveSurface>
                  </StaggerItem>
                </StaggerGroup>
              </Card>
            </RevealOnScroll>
          </section>

            {/* 9. How RailPulse AI Works — Connected Animated Pipeline */}
            <section id="how-it-works" aria-label="How RailPulse AI works" className="space-y-8">
              <RevealOnScroll className="max-w-2xl space-y-2">
                <MonoLabel>WORKFLOW PIPELINE</MonoLabel>
                <Heading as="h2" size="lg">
                  How RailPulse AI Works
                </Heading>
              </RevealOnScroll>

                <div className="relative">
                  <AnimatedLineDraw className="pointer-events-none absolute top-9 right-12 left-12 hidden h-px bg-linear-to-r from-(--rp-accent)/10 via-(--rp-accent)/60 to-(--rp-accent)/10 lg:block" />
                  <StaggerGroup onScroll className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {HOW_IT_WORKS_STEPS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <StaggerItem key={item.step}>
                          <InteractiveSurface className="h-full">
                                    <SpotlightCard className="h-full rounded-xl">
                                      <Card variant="interactive" className="h-full p-5">
                                        <div className="flex items-center justify-between">
                                          <span className="rounded-md border border-(--rp-accent)/30 bg-(--rp-accent-soft) px-2 py-0.5 font-mono text-xs font-bold text-(--rp-accent)">
                                            STEP {item.step}
                                          </span>
                                            <Icon className="h-4 w-4 text-(--rp-text-muted)" aria-hidden="true" />
                                          </div>
                                          <h3 className="mt-4 font-display text-sm font-bold text-(--rp-text)">
                                            {item.title}
                                          </h3>
                                          <Text variant="muted" className="mt-1.5 text-xs leading-relaxed">
                                            {item.body}
                                          </Text>
                                      </Card>
                                    </SpotlightCard>
                                  </InteractiveSurface>
                                </StaggerItem>
                                );
              })}
                              </StaggerGroup>
                            </div>
                          </section>

                          {/* 10. AWS Technology Architecture */}
                          <section id="architecture" aria-label="AWS technology architecture" className="space-y-8">
                            <RevealOnScroll className="max-w-2xl space-y-2">
                              <MonoLabel>CLOUD ARCHITECTURE</MonoLabel>
                              <Heading as="h2" size="lg">
                                Built on Serverless AWS Infrastructure
                              </Heading>
                              <Text variant="muted">
                                Decoupled Next.js frontend, Zod-validated TypeScript Lambda services, ephemeral S3
                                frame processing, and AWS CDK infrastructure-as-code.
                              </Text>
                            </RevealOnScroll>

                            <StaggerGroup onScroll className="grid gap-4 sm:grid-cols-2">
                              {AWS_STACK.map((item) => {
                                const Icon = item.icon;
                                return (
                                  <StaggerItem key={item.service}>
                                    <InteractiveSurface className="h-full">
                                      <SpotlightCard className="h-full rounded-xl">
                                        <Card variant="interactive" className="flex h-full items-start gap-4 p-5">
                                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-(--rp-accent)/30 bg-(--rp-accent-soft)">
                                            <Icon className="h-5 w-5 text-(--rp-accent)" aria-hidden="true" />
                                          </div>
                                          <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <h3 className="font-display text-sm font-bold text-(--rp-text)">
                                                {item.service}
                                              </h3>
                                              <span className="rounded border border-(--rp-border) bg-(--rp-surface) px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-(--rp-text-subtle)">
                                                {item.tag}
                                              </span>
                                        </div>
                                        <Text variant="muted" className="mt-1.5 text-xs leading-relaxed">
                                          {item.role}
                                        </Text>
                                      </div>
                                    </Card>
                          </SpotlightCard>
                        </InteractiveSurface>
                </StaggerItem>
                  );
            })}
                </StaggerGroup>
            </section>

          {/* 11. Innovation & Differentiation + 12. Privacy & Passenger Safety */}
          <section
            id="privacy"
            aria-label="Innovation, privacy, and passenger safety"
            className="grid gap-6 lg:grid-cols-2"
          >
            <RevealOnScroll>
              <InteractiveSurface className="h-full">
                <SpotlightCard className="h-full rounded-xl">
                  <Card className="h-full p-6">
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
                </SpotlightCard>
              </InteractiveSurface>
            </RevealOnScroll>

                <RevealOnScroll delay={0.1}>
                  <InteractiveSurface className="h-full">
                    <SpotlightCard className="h-full rounded-xl">
                      <Card variant="accent" className="h-full p-6">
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
                    </SpotlightCard>
                  </InteractiveSurface>
                </RevealOnScroll>
            </section>

            {/* 13. Frequently Asked Questions */}
            <section id="faq" aria-label="Frequently asked questions" className="space-y-5">
              <RevealOnScroll className="max-w-2xl space-y-2">
                <MonoLabel>FAQ</MonoLabel>
                <Heading as="h2" size="lg">
                  Frequently Asked Questions
                </Heading>
              </RevealOnScroll>
              <RevealOnScroll delay={0.08}>
                <FaqSection />
              </RevealOnScroll>
            </section>

            {/* 14. Final Call-to-Action */}
            <section aria-label="Final call to action">
              <RevealOnScroll>
                <SpotlightCard className="rounded-xl">
                  <Card className="relative overflow-hidden border-(--rp-accent)/30 p-6 sm:p-10">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-(--rp-accent)/15 blur-3xl"
                    />
                    <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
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
                            className="group inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-(--rp-accent) px-5 text-sm font-semibold text-(--rp-accent-foreground) shadow-(--rp-shadow-sm) transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-(--rp-accent-hover)"
                          >
                            <span>Explore Live Radar</span>
                            <ArrowRight
                              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-(--rp-border) bg-(--rp-surface) px-5 text-sm font-semibold text-(--rp-text) transition-colors hover:border-(--rp-accent)"
                >
                  Open Guest Demo
                </Link>
                <Link
                  href="/design-system"
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-(--rp-border) bg-(--rp-bg-elevated) px-4 text-sm font-medium text-(--rp-text-muted) transition-colors hover:text-(--rp-text)"
                >
                  Design System
                </Link>
              </div>
            </div>
          </Card>
        </SpotlightCard>
      </RevealOnScroll>
    </section>
      </main >

  {/* 15. Professional Footer */ }
  <LandingFooter />
    </div >
  );
}
