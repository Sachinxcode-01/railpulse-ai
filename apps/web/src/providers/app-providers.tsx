"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { PwaNetworkManager } from "@/components/shared/pwa-network-manager";
import { ToastProvider } from "@/components/ui/toast";
import { useUiStore } from "@/stores/ui-store";

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const textScale = useUiStore((s) => s.textScale);
  const setTextScale = useUiStore((s) => s.setTextScale);
  const setIsOffline = useUiStore((s) => s.setIsOffline);

  useEffect(() => {
    try {
        const savedTheme = window.localStorage.getItem("railpulse-theme");
        if (savedTheme === "light" || savedTheme === "dark") {
          setTheme(savedTheme);
        }
        const savedLocale = window.localStorage.getItem("railpulse-locale");
        if (savedLocale === "en" || savedLocale === "hi" || savedLocale === "mr") {
          setLocale(savedLocale);
        }
        const savedScale = window.localStorage.getItem("railpulse-text-scale");
        if (savedScale === "normal" || savedScale === "large" || savedScale === "xlarge") {
          setTextScale(savedScale);
        }
      } catch {
        // Ignore storage errors
      }
}, [setLocale, setTextScale, setTheme]);

useEffect(() => {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}, [theme]);

useEffect(() => {
  const root = document.documentElement;
  root.lang = locale;
  root.style.fontSize =
    textScale === "xlarge" ? "125%" : textScale === "large" ? "112.5%" : "100%";
}, [locale, textScale]);

useEffect(() => {
  const syncNetwork = () => setIsOffline(!navigator.onLine);
  syncNetwork();
  window.addEventListener("online", syncNetwork);
  window.addEventListener("offline", syncNetwork);
  return () => {
    window.removeEventListener("online", syncNetwork);
    window.removeEventListener("offline", syncNetwork);
  };
}, [setIsOffline]);

return (
  <QueryClientProvider client={queryClient}>
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <PwaNetworkManager />
        {children}
      </ToastProvider>
    </MotionConfig>
  </QueryClientProvider>
);
}
