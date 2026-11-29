"use client";

import { Moon, Sun } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";

export function ThemeToggle() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)] px-3 text-xs font-medium text-[var(--rp-text)] transition-colors hover:border-[var(--rp-accent)]"
    >
      {theme === "dark" ? (
        <>
          <Sun className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[#3B82F6]" aria-hidden="true" />
          <span className="hidden sm:inline">Midnight</span>
        </>
      )}
    </button>
  );
}
