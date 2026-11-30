"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Compass,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  TrainFront,
  WifiOff,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { RAILWAY_LINES, type RailwayLineId } from "@railpulse/constants";
import { PageTransition } from "@/components/motion/primitives";
import { getTranslation } from "@/i18n/translations";
import { AccessibilityControls } from "@/components/shared/accessibility-controls";
import { FreshnessIndicator } from "@/components/shared/freshness-indicator";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { NAV_ITEMS } from "./nav-config";

const LINE_IDS: readonly RailwayLineId[] = ["WR", "CR", "HR", "TH"];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const reducedMotion = useReducedMotion();
  const locale = useUiStore((s) => s.locale);
  const t = getTranslation(locale);
  const isOffline = useUiStore((s) => s.isOffline);
  const selectedLine = useUiStore((s) => s.selectedLine);
  const setSelectedLine = useUiStore((s) => s.setSelectedLine);
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const mobileDrawerOpen = useUiStore((s) => s.mobileDrawerOpen);
  const setMobileDrawerOpen = useUiStore((s) => s.setMobileDrawerOpen);

  const activeNav = NAV_ITEMS.find((item) => item.href === pathname) ?? NAV_ITEMS[0];
  const activeLineMeta = RAILWAY_LINES[selectedLine];

  return (
    <div className="flex min-h-screen flex-col bg-(--rp-bg) text-(--rp-text) lg:flex-row">
      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-(--rp-accent) focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-(--rp-accent-foreground)"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={cn(
          "hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col lg:border-r lg:border-(--rp-border) lg:bg-(--rp-bg-elevated) lg:transition-[width] lg:duration-200",
          sidebarCollapsed ? "lg:w-20" : "lg:w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-(--rp-border) px-4">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-none"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-(--rp-accent)/40 bg-midnight">
              <Compass className="h-5 w-5 text-electric-cyan" aria-hidden="true" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <span className="block truncate font-display text-base font-bold tracking-tight">
                  RailPulse AI
                </span>
                <span className="block truncate font-mono text-[10px] uppercase tracking-widest text-(--rp-text-muted)">
                  Mumbai Suburban
                </span>
              </div>
            )}
          </Link>

          <Tooltip content={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} side="bottom">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebarCollapsed}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={!sidebarCollapsed}
              className="h-8 w-8 shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </Tooltip>
        </div>

          <nav className="flex-1 space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              const label = t.nav[item.href] ?? item.label;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={sidebarCollapsed ? label : undefined}
                  className={cn(
                    "group relative flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-150",
                    active
                    ? "text-(--rp-accent)"
                    : "text-(--rp-text-muted) hover:bg-(--rp-surface) hover:text-(--rp-text)",
                    sidebarCollapsed && "justify-center px-0",
                )
            }
              >
            {active &&
              (reducedMotion ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg border border-(--rp-accent)/40 bg-(--rp-accent-soft)"
                />
              ) : (
                <motion.span
                  layoutId="desktop-nav-active"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-lg border border-(--rp-accent)/40 bg-(--rp-accent-soft)"
                />
              ))}
            <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
            {!sidebarCollapsed && <span className="relative z-10 truncate">{label}</span>}
          </Link>
          );
          })}
        </nav>

        <div className="border-t border-(--rp-border) p-3">
          {!sidebarCollapsed ? (
            <div className="rounded-lg border border-(--rp-border) bg-(--rp-surface) p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-(--rp-text-subtle)">
                  Active Corridor
                </span>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: activeLineMeta.accentHex }}
                  aria-hidden="true"
                />
              </div>
              <p className="mt-1 font-display text-xs font-semibold text-(--rp-text)">
                {activeLineMeta.name}
              </p>
              <p className="font-mono text-[11px] text-(--rp-text-muted)">
                {activeLineMeta.corridor}
              </p>
            </div>
          ) : (
            <div className="flex justify-center">
              <ThemeToggle />
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Desktop Top Navigation */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-4 border-b border-(--rp-border) bg-(--rp-bg-elevated)/90 px-6 backdrop-blur-md lg:flex">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-semibold text-(--rp-text)">
                {activeNav.label}
              </span>
              <span className="text-(--rp-border-strong)" aria-hidden="true">
                /
              </span>
              <span className="truncate text-xs text-(--rp-text-muted)">
                {activeNav.subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AccessibilityControls />
            <FreshnessIndicator
              status={isOffline ? "offline" : "fresh"}
              label={isOffline ? "OFFLINE" : "TELEMETRY READY"}
            />

            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-(--rp-border) bg-(--rp-surface) px-3 text-xs font-semibold text-(--rp-text) transition-colors hover:border-(--rp-accent)">
                <TrainFront
                  className="h-3.5 w-3.5"
                  style={{ color: activeLineMeta.accentHex }}
                  aria-hidden="true"
                />
                <span>{activeLineMeta.shortName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-(--rp-text-muted)" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Mumbai Suburban Corridors</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {LINE_IDS.map((id) => {
                  const meta = RAILWAY_LINES[id];
                  return (
                    <DropdownMenuItem
                      key={id}
                      onClick={() => setSelectedLine(id)}
                      icon={
                        <span
                          className="inline-block h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: meta.accentHex }}
                        />
                      }
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span>{meta.name}</span>
                        {selectedLine === id && (
                          <span className="font-mono text-[10px] text-(--rp-accent)">ACTIVE</span>
                        )}
                      </span>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeToggle />
          </div>
        </header>

        {/* Mobile / Tablet Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-(--rp-border) bg-(--rp-bg-elevated)/95 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileDrawerOpen}
              className="h-9 w-9"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Link href="/" className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-(--rp-accent)" aria-hidden="true" />
              <span className="font-display text-base font-bold tracking-tight">
                RailPulse AI
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-md border border-(--rp-border) bg-(--rp-surface) px-2 py-1 font-mono text-[11px] font-semibold text-(--rp-text) sm:inline-flex">
              {activeLineMeta.id}
            </span>
            <ThemeToggle />
          </div>
        </header>

        {isOffline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-crowd-moderate/40 bg-crowd-moderate/15 px-4 py-2 text-xs font-medium text-crowd-moderate"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              You are currently offline. Cached station metadata remains available; live updates are
              paused.
            </span>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8"
        >
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>

      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-(--rp-border) bg-(--rp-bg-elevated)/95 backdrop-blur-md lg:hidden"
      >
        {
          NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors",
                  active
                    ? "text-(--rp-accent)"
                    : "text-(--rp-text-muted) hover:text-(--rp-text)",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate">{item.mobileLabel}</span>
              </Link>
            );
          })
        }
      </nav>

      {/* Mobile / Tablet Slide-over Drawer */}
      <Drawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        side="left"
        title="RailPulse AI"
        description="Mumbai Suburban Crowd Intelligence"
      >
        <div className="space-y-6">
          <nav aria-label="Drawer navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "border border-(--rp-accent)/40 bg-(--rp-accent-soft) text-(--rp-accent)"
                      : "text-(--rp-text-muted) hover:bg-(--rp-surface) hover:text-(--rp-text)",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="block">{item.label}</span>
                    <span className="block text-[11px] text-(--rp-text-subtle)">
                      {item.subtitle}
                    </span>
                  </div>
                </Link>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-(--rp-border) pt-4">
            <span className="block font-mono text-[10px] uppercase tracking-wider text-(--rp-text-subtle)">
              Corridor Filter
            </span>
            <div className="grid grid-cols-2 gap-2">
              {LINE_IDS.map((id) => {
                const meta = RAILWAY_LINES[id];
                const active = selectedLine === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedLine(id)}
                    aria-pressed={active}
                    className={cn(
                      "min-h-10 cursor-pointer rounded-lg border px-3 text-left text-xs font-semibold transition-colors",
                      active
                        ? "border-(--rp-accent) bg-(--rp-accent-soft) text-(--rp-accent)"
                        : "border-(--rp-border) bg-(--rp-surface) text-(--rp-text-muted)",
                    )}
                  >
                    {meta.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
