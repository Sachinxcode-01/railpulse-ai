import { Clock, Radio, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

export type FreshnessStatus = "live" | "fresh" | "aging" | "stale" | "offline";

export interface FreshnessIndicatorProps {
  updatedAt?: string | Date;
  status?: FreshnessStatus;
  label?: string;
  className?: string;
}

function deriveStatus(updatedAt?: string | Date): {
  status: FreshnessStatus;
  relative: string;
} {
  if (!updatedAt) {
    return { status: "stale", relative: "No timestamp" };
  }
  const ts = typeof updatedAt === "string" ? new Date(updatedAt).getTime() : updatedAt.getTime();
  if (Number.isNaN(ts)) {
    return { status: "stale", relative: "Unknown" };
  }
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) {
    return { status: "live", relative: diffSec <= 5 ? "Just now" : `${diffSec}s ago` };
  }
  const diffMin = Math.round(diffSec / 60);
  if (diffMin <= 5) {
    return { status: "fresh", relative: `${diffMin}m ago` };
  }
  if (diffMin <= 15) {
    return { status: "aging", relative: `${diffMin}m ago` };
  }
  return { status: "stale", relative: `${diffMin}m ago` };
}

const STATUS_STYLES: Record<
  FreshnessStatus,
  { badge: string; dot: string; text: string; defaultLabel: string }
> = {
  live: {
    badge: "border-crowd-low/40 bg-crowd-low/12 text-crowd-low",
    dot: "bg-crowd-low",
    text: "text-crowd-low",
    defaultLabel: "LIVE",
  },
  fresh: {
    badge: "border-(--rp-accent)/40 bg-(--rp-accent-soft) text-(--rp-accent)",
    dot: "bg-(--rp-accent)",
    text: "text-(--rp-accent)",
    defaultLabel: "FRESH",
  },
  aging: {
    badge: "border-crowd-moderate/40 bg-crowd-moderate/12 text-crowd-moderate",
    dot: "bg-crowd-moderate",
    text: "text-crowd-moderate",
    defaultLabel: "AGING",
  },
  stale: {
    badge: "border-crowd-unknown/40 bg-crowd-unknown/15 text-crowd-unknown",
    dot: "bg-crowd-unknown",
    text: "text-crowd-unknown",
    defaultLabel: "STALE",
  },
  offline: {
    badge: "border-crowd-severe/40 bg-crowd-severe/12 text-crowd-severe",
    dot: "bg-crowd-severe",
    text: "text-crowd-severe",
    defaultLabel: "OFFLINE",
  },
};

export function FreshnessIndicator({
  updatedAt,
  status: explicitStatus,
  label,
  className,
}: FreshnessIndicatorProps) {
  const derived = deriveStatus(updatedAt);
  const resolvedStatus = explicitStatus ?? derived.status;
  const style = STATUS_STYLES[resolvedStatus];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
        style.badge,
        className,
      )}
    >
      {resolvedStatus === "live" ? (
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-crowd-low opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-crowd-low" />
        </span>
      ) : resolvedStatus === "offline" ? (
        <WifiOff className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : resolvedStatus === "fresh" ? (
        <Radio className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{label ?? style.defaultLabel}</span>
      {updatedAt && <span className="tabular-nums opacity-85">· {derived.relative}</span>}
    </span>
  );
}
