"use client";

import Link from "next/link";
import { ArrowRight, Menu, TrainFront } from "lucide-react";
import { useState } from "react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";

const ANCHOR_LINKS = [
  { href: "#network", label: "Network" },
  { href: "#radar-demo", label: "12-Coach Radar" },
  { href: "#scanner-demo", label: "AI Scanner" },
  { href: "#architecture", label: "AWS Stack" },
  { href: "#privacy", label: "Privacy" },
  { href: "#faq", label: "FAQ" },
] as const;

export function LandingHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
      <header className="sticky top-0 z-40 border-b border-(--rp-border)/80 bg-(--rp-bg-elevated)/75 backdrop-blur-xl supports-backdrop-filter:bg-(--rp-bg-elevated)/65">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="h-9 w-9 cursor-pointer lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
                <Link href="/" className="group flex cursor-pointer items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-(--rp-accent)/40 bg-midnight transition-transform duration-200 group-hover:scale-105">
                    <TrainFront className="h-4 w-4 text-electric-cyan" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="block font-display text-base font-bold tracking-tight text-(--rp-text)">
                      RailPulse AI
                    </span>
                    <span className="hidden font-mono text-[10px] uppercase tracking-widest text-(--rp-text-subtle) sm:block">
                      Mumbai Suburban
                    </span>
                  </div>
                </Link>
              </div>

              <nav aria-label="Landing sections" className="hidden items-center gap-1 lg:flex">
                {ANCHOR_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium text-(--rp-text-muted) transition-colors duration-200 hover:bg-(--rp-surface) hover:text-(--rp-text)"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <div className="flex items-center gap-2.5">
                <Link
                  href="/demo"
                  className="hidden min-h-9 cursor-pointer items-center rounded-lg px-3 text-xs font-semibold text-(--rp-text-muted) transition-colors duration-200 hover:bg-(--rp-surface) hover:text-(--rp-text) sm:inline-flex"
                >
                  Guest Demo
                </Link>
                <Link
                  href="/dashboard"
                  className="group inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-(--rp-accent) px-3.5 text-xs font-semibold text-(--rp-accent-foreground) shadow-(--rp-shadow-sm) transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-(--rp-accent-hover)"
                >
                  <span>Explore Live Radar</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <ThemeToggle />
              </div>
          </div>

          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            side="left"
            title="RailPulse AI"
            description="Mumbai Suburban Crowd Intelligence"
          >
            <div className="space-y-6">
              <nav aria-label="Mobile landing sections" className="space-y-1">
                {ANCHOR_LINKS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-(--rp-text-muted) transition-colors hover:bg-(--rp-surface) hover:text-(--rp-text)"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>

              <div className="space-y-2 border-t border-(--rp-border) pt-4">
                <Link
                  href="/dashboard"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-(--rp-accent) px-4 text-sm font-semibold text-(--rp-accent-foreground)"
                >
                  <span>Explore Live Radar</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/demo"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-11 w-full items-center justify-center rounded-lg border border-(--rp-border) bg-(--rp-surface) px-4 text-sm font-semibold text-(--rp-text)"
                >
                  Open Guest Demo
                </Link>
              </div>
            </div>
          </Drawer>
      </header>
      );
}
