"use client";

import { useEffect, useState } from "react";
import { Download, Globe, Type } from "lucide-react";
import { getTranslation, type SupportedLocale, type TextScale } from "@/i18n/translations";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import {
  clearDeferredInstallPrompt,
  getDeferredInstallPrompt,
  subscribeInstallPrompt,
} from "./pwa-network-manager";

const LOCALES: readonly { id: SupportedLocale; short: string; label: string }[] = [
  { id: "en", short: "EN", label: "English" },
  { id: "hi", short: "हिं", label: "हिन्दी" },
  { id: "mr", short: "म", label: "मराठी" },
];

const SCALES: readonly { id: TextScale; short: string; label: string }[] = [
  { id: "normal", short: "A", label: "Standard text size" },
  { id: "large", short: "A+", label: "Large text size" },
  { id: "xlarge", short: "A++", label: "Extra large text size" },
];

export function AccessibilityControls({ compact = false }: { compact?: boolean }) {
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const textScale = useUiStore((s) => s.textScale);
  const setTextScale = useUiStore((s) => s.setTextScale);

  const [canInstall, setCanInstall] = useState(false);
  const t = getTranslation(locale);

  useEffect(() => {
    setCanInstall(Boolean(getDeferredInstallPrompt()));
    return subscribeInstallPrompt(() => {
      setCanInstall(Boolean(getDeferredInstallPrompt()));
    });
  }, []);

  async function handleInstall() {
    const prompt = getDeferredInstallPrompt();
    if (!prompt) return;
    await prompt.prompt();
    await prompt.userChoice;
    clearDeferredInstallPrompt();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* Language Selector */}
      <div
        className="inline-flex items-center rounded-lg border border-(--rp-border) bg-(--rp-surface) p-0.5"
        role="group"
        aria-label={t.workflows.languageLabel}
      >
        <Globe className="mx-1.5 h-3.5 w-3.5 text-(--rp-text-muted)" aria-hidden="true" />
        {LOCALES.map((loc) => (
          <button
            key={loc.id}
            type="button"
            aria-label={loc.label}
            aria-pressed={locale === loc.id}
            onClick={() => setLocale(loc.id)}
            className={cn(
              "cursor-pointer rounded-md px-1.5 py-1 font-mono text-[10px] font-semibold transition-colors",
              locale === loc.id
                ? "bg-(--rp-bg-elevated) text-(--rp-accent)"
                : "text-(--rp-text-muted) hover:text-(--rp-text)",
            )}
          >
            {loc.short}
          </button>
        ))}
      </div>

      {/* Text Scale Selector */}
      {!compact && (
        <div
          className="inline-flex items-center rounded-lg border border-(--rp-border) bg-(--rp-surface) p-0.5"
          role="group"
          aria-label={t.workflows.textSizeLabel}
        >
          <Type className="mx-1.5 h-3.5 w-3.5 text-(--rp-text-muted)" aria-hidden="true" />
          {SCALES.map((sc) => (
            <button
              key={sc.id}
              type="button"
              aria-label={sc.label}
              aria-pressed={textScale === sc.id}
              onClick={() => setTextScale(sc.id)}
              className={cn(
                "cursor-pointer rounded-md px-1.5 py-1 font-mono text-[10px] font-semibold transition-colors",
                textScale === sc.id
                  ? "bg-(--rp-bg-elevated) text-(--rp-accent)"
                  : "text-(--rp-text-muted) hover:text-(--rp-text)",
              )}
            >
              {sc.short}
            </button>
          ))}
        </div>
      )}

      {/* Installable PWA Trigger */}
      {canInstall && (
        <button
          type="button"
          onClick={() => void handleInstall()}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-(--rp-accent)/40 bg-(--rp-accent-soft) px-2.5 font-mono text-[11px] font-semibold text-(--rp-accent) hover:bg-(--rp-accent) hover:text-(--rp-accent-foreground)"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.workflows.installApp}</span>
        </button>
      )}
    </div>
  );
}
