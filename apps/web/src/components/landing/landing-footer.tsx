import Link from "next/link";
import { TrainFront } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-(--rp-border) bg-(--rp-bg-elevated)">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-(--rp-accent)/40 bg-midnight">
                <TrainFront className="h-4 w-4 text-electric-cyan" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold text-(--rp-text)">
                RailPulse AI
              </span>
            </Link>
            <p className="max-w-md text-xs leading-relaxed text-(--rp-text-muted)">
              AI-powered crowd intelligence for Mumbai suburban rail commuters. Built with strict
              privacy-by-design, honest doorway estimation scopes, and isolated guest demo data.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-(--rp-text-subtle)">
              Platform
            </h3>
            <ul className="space-y-2 text-xs text-(--rp-text-muted)">
              <li>
                <Link href="/dashboard" className="hover:text-(--rp-accent)">
                  Explore Live Radar
                </Link>
              </li>
              <li>
                <Link href="/demo" className="hover:text-(--rp-accent)">
                  Guest Demo Sandbox
                </Link>
              </li>
              <li>
                  <Link href="/planner" className="hover:text-(--rp-accent)">
                    Crowd-Aware Journey Planner
                  </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-(--rp-text-subtle)">
              Architecture
            </h3>
            <ul className="space-y-2 text-xs text-(--rp-text-muted)">
              <li>
                <a href="#how-it-works" className="hover:text-(--rp-accent)">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#architecture" className="hover:text-(--rp-accent)">
                  AWS Technology Stack
                </a>
              </li>
              <li>
                <a href="#privacy" className="hover:text-(--rp-accent)">
                  Privacy &amp; Safety
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-(--rp-accent)">
                  FAQ
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-(--rp-border) pt-6 text-xs text-(--rp-text-subtle)">
          <p>
            RailPulse AI · Hackathon Prototype. Demonstration datasets are simulated and not
            affiliated with Indian Railways.
          </p>
          <p className="font-mono">WR · CR · HR · TH</p>
        </div>
      </div>
    </footer>
  );
}
