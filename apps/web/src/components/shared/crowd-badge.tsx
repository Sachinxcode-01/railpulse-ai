import { AlertTriangle, CheckCircle2, HelpCircle, MinusCircle, ShieldAlert } from "lucide-react";
import { CROWD_LEVEL_META, type CrowdLevel } from "@railpulse/constants";

interface CrowdBadgeProps {
  level: CrowdLevel;
  compact?: boolean;
}

const LEVEL_ICONS = {
  low: CheckCircle2,
  moderate: MinusCircle,
  high: AlertTriangle,
  severe: ShieldAlert,
  unknown: HelpCircle,
} as const;

export function CrowdBadge({ level, compact = false }: CrowdBadgeProps) {
  const meta = CROWD_LEVEL_META[level];
  const Icon = LEVEL_ICONS[level];

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-medium tracking-wide"
      style={{
        borderColor: `${meta.hex}55`,
        backgroundColor: `${meta.hex}18`,
        color: meta.hex,
      }}
      title={meta.description}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? meta.shortCode : meta.label}</span>
    </span>
  );
}
