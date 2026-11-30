import { AlertTriangle, CheckCircle2, HelpCircle, MinusCircle, ShieldAlert } from "lucide-react";
import { CROWD_LEVEL_META, type CrowdLevel } from "@railpulse/constants";
import { cn } from "@/lib/utils";

export interface CrowdBadgeProps {
  level: CrowdLevel;
  compact?: boolean;
  size?: "sm" | "md";
  densityScore?: number;
  className?: string;
}

const LEVEL_ICONS = {
  low: CheckCircle2,
  moderate: MinusCircle,
  high: AlertTriangle,
  severe: ShieldAlert,
  unknown: HelpCircle,
} as const;

  export function CrowdBadge({
    level,
    compact = false,
    size = "md",
    densityScore,
    className,
  }: CrowdBadgeProps) {
    const meta = CROWD_LEVEL_META[level];
    const Icon = LEVEL_ICONS[level];

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-md border font-mono font-medium tracking-wide",
          size === "sm" ? "px-1.5 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
          className,
        )}
        style={{
          borderColor: `${meta.hex}55`,
          backgroundColor: `${meta.hex}18`,
          color: meta.hex,
        }}
        title={meta.description}
      >
        <Icon
          className={cn("shrink-0", size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5")}
          aria-hidden="true"
        />
        <span>{compact ? meta.shortCode : meta.label}</span>
        {densityScore !== undefined && (
          <span className="tabular-nums opacity-85">· {Math.round(densityScore)}%</span>
        )}
      </span>
    );
  }
