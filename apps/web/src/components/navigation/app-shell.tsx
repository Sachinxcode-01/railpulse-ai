"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Compass, FlaskConical, Home, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useUiStore } from "@/stores/ui-store";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/dashboard", label: "Live Radar", icon: Activity },
  { href: "/demo", label: "Guest Demo", icon: FlaskConical },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isOffline = useUiStore((s) => s.isOffline);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--rp-bg)] text-[var(--rp-text)] lg:flex-row">
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--rp-border)] lg:bg-[var(--rp-bg-elevated)]"
      >
        <div className="flex h-16 items-center gap-3 border-b border-[var(--rp-border)] px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#22D3EE]/40 bg-[#070B14]">
            <Compass className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />
          </div>
          <div>
            <span className="block font-[family-name:var(--font-display)] text-base font-bold tracking-tight">
              RailPulse AI
            </span>
            <span className="block font-mono text-[10px] uppercase tracking-widest text-[var(--rp-text-muted)]">
              Mumbai Suburban
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors ${
                  active
                    ? "border border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#22D3EE]"
                    : "text-[var(--rp-text-muted)] hover:bg-[var(--rp-surface)] hover:text-[var(--rp-text)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--rp-border)] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--rp-text-muted)]">Display</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Mobile / Tablet Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] px-4 lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#22D3EE]" aria-hidden="true" />
            <span className="font-[family-name:var(--font-display)] text-base font-bold tracking-tight">
              RailPulse AI
            </span>
          </Link>
          <ThemeToggle />
        </header>

        {isOffline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-[#F59E0B]/40 bg-[#F59E0B]/15 px-4 py-2 text-xs font-medium text-[#F59E0B]"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              You are currently offline. Cached station metadata remains available; live updates are paused.
            </span>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-[var(--rp-border)] bg-[var(--rp-bg-elevated)] lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-14 flex-col items-center justify-center gap-1 px-2 text-[11px] font-medium transition-colors ${
                active
                  ? "text-[#22D3EE]"
                  : "text-[var(--rp-text-muted)] hover:text-[var(--rp-text)]"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
