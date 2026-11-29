"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <h1 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#EF4444]">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-[var(--rp-text-muted)]">
        {error.message || "An unexpected error occurred while rendering RailPulse AI."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-5 min-h-10 cursor-pointer rounded-lg bg-[#22D3EE] px-4 text-xs font-semibold text-[#070B14]"
      >
        Try again
      </button>
    </div>
  );
}
