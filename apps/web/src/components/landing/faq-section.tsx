"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "Does RailPulse AI measure complete interior occupancy inside every coach?",
    a: "No. Image-based estimates from platform or doorway cameras only reflect visible doorway and platform passenger density. RailPulse AI explicitly scopes these counts as visible estimates and pairs them with confidence indicators.",
  },
  {
    q: "How does RailPulse AI protect commuter privacy?",
    a: "RailPulse AI never performs facial recognition or individual identity tracking. Any uploaded doorway frame is stored privately in Amazon S3, processed solely for anonymous passenger count estimation, and deleted immediately afterward.",
  },
  {
    q: "Is the data shown on the landing page and Guest Demo real-time railway telemetry?",
    a: "No. Every demonstration dataset on the landing page and /demo route uses clearly labeled simulated train compositions (demo_simulation) and is strictly isolated from genuine commuter reports.",
  },
  {
    q: "How does smart coach recommendation work across General, Ladies, and First Class coaches?",
    a: "Recommendations compare visible density scores, time-decayed commuter reports, and confidence levels across all 12 coaches so commuters can spot comparatively lighter boarding zones within their eligible coach category.",
  },
  {
    q: "What happens when commuter connectivity drops inside stations or tunnels?",
    a: "The web shell detects offline status, displays a clear non-blocking banner, pauses live polling, and preserves cached station metadata and corridor definitions.",
  },
] as const;

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const baseId = useId();

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        const buttonId = `${baseId}-btn-${idx}`;
        const panelId = `${baseId}-panel-${idx}`;

        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-xl border border-(--rp-border) bg-(--rp-bg-elevated)"
          >
            <button
              id={buttonId}
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-(--rp-text) transition-colors hover:bg-(--rp-surface)/60"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-(--rp-text-muted) transition-transform duration-200",
                  isOpen && "rotate-180 text-(--rp-accent)",
                )}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                className="border-t border-(--rp-border) px-5 py-4 text-sm leading-relaxed text-(--rp-text-muted)"
              >
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
