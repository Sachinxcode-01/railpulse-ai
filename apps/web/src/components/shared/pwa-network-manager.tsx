"use client";

import { useEffect } from "react";
import { AlertTriangle, WifiOff } from "lucide-react";
import { CORRIDOR_ROUTES, MUMBAI_STATIONS, RAILWAY_LINES } from "@railpulse/constants";
import { getTranslation } from "@/i18n/translations";
import { useUiStore } from "@/stores/ui-store";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const installListeners = new Set<() => void>();

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
  return deferredPrompt;
}

export function clearDeferredInstallPrompt() {
  deferredPrompt = null;
  installListeners.forEach((cb) => cb());
}

export function subscribeInstallPrompt(cb: () => void): () => void {
  installListeners.add(cb);
  return () => {
    installListeners.delete(cb);
  };
}

const REF_CACHE_KEY = "railpulse-ref-cache-v1";

export function PwaNetworkManager() {
  const isOffline = useUiStore((s) => s.isOffline);
  const locale = useUiStore((s) => s.locale);
  const t = getTranslation(locale);

  useEffect(() => {
    // Cache non-sensitive static railway reference data for low-bandwidth / offline access
    try {
      const payload = {
        cachedAtIso: new Date().toISOString(),
        lines: RAILWAY_LINES,
        stations: MUMBAI_STATIONS,
        corridors: CORRIDOR_ROUTES,
      };
      window.localStorage.setItem(REF_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in unsupported/restricted environments
      });
    }

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPrompt = e as BeforeInstallPromptEvent;
      installListeners.forEach((cb) => cb());
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    };
  }, []);

  if (!isOffline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-crowd-moderate/40 bg-crowd-moderate/12 px-4 py-2.5 text-xs text-(--rp-text)"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-start gap-2.5">
        <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-crowd-moderate" aria-hidden="true" />
        <div className="space-y-0.5">
          <p className="font-semibold text-crowd-moderate">{t.workflows.offlineBannerTitle}</p>
          <p className="text-(--rp-text-muted)">{t.workflows.offlineBannerBody}</p>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-(--rp-text-subtle)">
            <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{t.workflows.offlineReportGuard}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
