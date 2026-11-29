import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <span className="font-mono text-xs uppercase tracking-widest text-[#22D3EE]">404</span>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold">
        Route not found
      </h1>
      <p className="mt-2 text-sm text-[var(--rp-text-muted)]">
        The requested RailPulse AI page does not exist or has not been deployed yet.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex min-h-10 items-center rounded-lg bg-[#22D3EE] px-4 text-xs font-semibold text-[#070B14]"
      >
        Return to Overview
      </Link>
    </div>
  );
}
