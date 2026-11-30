import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("rp-skeleton-shimmer rounded-lg bg-(--rp-surface)", className)}
      {...props}
    />
  );
}

export function MetricCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading metric"
      className="rounded-xl border border-(--rp-border) bg-(--rp-bg-elevated) p-5"
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-7 w-32" />
      <Skeleton className="mt-2 h-3 w-40" />
    </div>
  );
}

export function CoachRadarSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading 12-coach radar"
      className="space-y-4 rounded-xl border border-(--rp-border) bg-(--rp-bg-elevated) p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-6 w-52" />
        </div>
        <Skeleton className="h-8 w-28" />
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12">
        {Array.from({ length: 12 }, (_, idx) => (
          <Skeleton key={idx} className="h-28 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
