export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8" aria-busy="true">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-[var(--rp-surface)]" />
      <div className="h-44 w-full animate-pulse rounded-xl bg-[var(--rp-surface)]" />
    </div>
  );
}
