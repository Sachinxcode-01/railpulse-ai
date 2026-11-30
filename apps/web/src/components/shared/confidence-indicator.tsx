import { cn } from "@/lib/utils";

export interface ConfidenceIndicatorProps {
  /** Normalized 0-1 or 0-100 confidence score */
  confidence: number;
  sourceLabel?: string;
  compact?: boolean;
  className?: string;
}

function normalizeConfidence(value: number): number {
  if (Number.isNaN(value) || value <= 0) return 0;
  const pct = value <= 1 ? value * 100 : value;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

function getConfidenceTier(pct: number): {
  label: string;
  bars: number;
  colorClass: string;
} {
  if (pct >= 80) {
    return { label: "High", bars: 4, colorClass: "bg-crowd-low text-crowd-low" };
  }
  if (pct >= 55) {
    return { label: "Moderate", bars: 3, colorClass: "bg-(--rp-accent) text-(--rp-accent)" };
  }
  if (pct >= 30) {
    return { label: "Low", bars: 2, colorClass: "bg-crowd-moderate text-crowd-moderate" };
  }
  return { label: "Weak", bars: 1, colorClass: "bg-crowd-unknown text-crowd-unknown" };
}

export function ConfidenceIndicator({
  confidence,
  sourceLabel,
  compact = false,
  className,
}: ConfidenceIndicatorProps) {
  const pct = normalizeConfidence(confidence);
  const tier = getConfidenceTier(pct);

  return (
    <div
      className={cn("inline-flex items-center gap-2", className)}
      aria-label={`Confidence ${pct}% (${tier.label})${sourceLabel ? `, source: ${sourceLabel}` : ""}`}
    >
      <span className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => {
          const active = bar <= tier.bars;
          const heightClass =
            bar === 1 ? "h-1.5" : bar === 2 ? "h-2" : bar === 3 ? "h-2.5" : "h-3";
          return (
            <span
              key={bar}
              className={cn(
                "w-1 rounded-xs transition-colors",
                heightClass,
                active ? tier.colorClass.split(" ")[0] : "bg-(--rp-border-strong)/60",
              )}
            />
          );
        })}
      </span>
      <span className="font-mono text-xs tabular-nums text-(--rp-text)">
        {pct}%
      </span>
      {!compact && (
        <span className={cn("font-mono text-[11px] font-medium", tier.colorClass.split(" ")[1])}>
          {tier.label}
        </span>
      )}
      {sourceLabel && (
        <span className="text-[11px] text-(--rp-text-muted)">· {sourceLabel}</span>
      )}
    </div>
  );
}
