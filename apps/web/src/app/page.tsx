import Link from "next/link";
import { ArrowRight, Eye, ShieldCheck, TrainFront } from "lucide-react";
import { NetworkHeroSvg } from "@/components/animations/network-hero-svg";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--rp-bg)] text-[var(--rp-text)]">
      {/* Top Header */}
      <header className="border-b border-[var(--rp-border)] bg-[var(--rp-bg-elevated)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#22D3EE]/40 bg-[#070B14]">
              <TrainFront className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
            </span>
            <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">
              RailPulse AI
            </span>
          </Link>

          <nav aria-label="Landing navigation" className="flex items-center gap-3">
            <Link
              href="/demo"
              className="hidden min-h-10 items-center rounded-lg px-3 text-sm font-medium text-[var(--rp-text-muted)] transition-colors hover:text-[var(--rp-text)] sm:inline-flex"
            >
              Guest Demo
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#22D3EE] px-4 text-sm font-semibold text-[#070B14] transition-opacity hover:opacity-90"
            >
              <span>Live Radar</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-3 py-1 font-mono text-xs text-[#22D3EE]">
              MUMBAI SUBURBAN CORRIDOR INTELLIGENCE
            </div>

            <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight sm:text-5xl">
              Find comparatively lighter coaches before the train arrives.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--rp-text-muted)] sm:text-lg">
              RailPulse AI combines privacy-first visible passenger density estimation with
              time-decayed commuter observations across Western, Central, Harbour, and Trans-Harbour
              lines.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/demo"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#22D3EE] px-5 text-sm font-semibold text-[#070B14] transition-opacity hover:opacity-90"
              >
                <span>Explore Guest Demo</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-11 items-center rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] px-5 text-sm font-semibold text-[var(--rp-text)] transition-colors hover:border-[#22D3EE]"
              >
                Open Commuter Radar
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <NetworkHeroSvg />
          </div>
        </div>

        {/* Core Pillars */}
        <section
          aria-label="Core platform capabilities"
          className="mt-16 grid gap-4 border-t border-[var(--rp-border)] pt-10 sm:grid-cols-3"
        >
          <div className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-5">
            <TrainFront className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-base font-bold">
              12-Coach Comparative Radar
            </h2>
            <p className="mt-1.5 text-sm text-[var(--rp-text-muted)]">
              Inspect General, Ladies, First Class, and Divyangjan coach density levels side-by-side
              with confidence scores.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-5">
            <Eye className="h-5 w-5 text-[#3B82F6]" aria-hidden="true" />
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-base font-bold">
              Honest AI Estimation
            </h2>
            <p className="mt-1.5 text-sm text-[var(--rp-text-muted)]">
              Platform and doorway vision estimates are explicitly scoped as visible passenger counts,
              never claimed as full interior occupancy.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] p-5">
            <ShieldCheck className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-base font-bold">
              Privacy-By-Design
            </h2>
            <p className="mt-1.5 text-sm text-[var(--rp-text-muted)]">
              Zero facial recognition or identity tracking. Uploaded scanner frames are kept private
              and deleted immediately after processing.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
