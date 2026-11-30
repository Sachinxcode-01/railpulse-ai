import { AlertTriangle, Inbox, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-(--rp-border-strong) bg-(--rp-surface)/40 px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-(--rp-border) bg-(--rp-bg-elevated) text-(--rp-text-muted)">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-(--rp-text)">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-(--rp-text-muted)">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: string;
  description: string;
  errorCode?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title = "Telemetry unavailable",
  description,
  errorCode,
  onRetry,
  retryLabel = "Retry",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-4 rounded-xl border border-crowd-severe/40 bg-crowd-severe/10 p-5 sm:flex-row sm:items-center",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-crowd-severe" aria-hidden="true" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-sm font-bold text-(--rp-text)">{title}</h3>
            {errorCode && (
              <span className="rounded border border-crowd-severe/40 bg-crowd-severe/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-crowd-severe">
                {errorCode}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-(--rp-text-muted)">{description}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          className="shrink-0"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
