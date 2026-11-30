"use client";

import { create } from "zustand";
import type { RailwayLineId } from "@railpulse/constants";
import type { Direction, ServiceType } from "@railpulse/contracts";

export type ThemeMode = "dark" | "light";

interface UiState {
  theme: ThemeMode;
  selectedLine: RailwayLineId;
  selectedStationCode: string;
  selectedDirection: Direction;
  selectedServiceType: ServiceType;
  useDemoAdapter: boolean;
  isOffline: boolean;
  sidebarCollapsed: boolean;
  mobileDrawerOpen: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSelectedLine: (line: RailwayLineId) => void;
  setSelectedStationCode: (code: string) => void;
  setSelectedDirection: (direction: Direction) => void;
  setSelectedServiceType: (serviceType: ServiceType) => void;
  setUseDemoAdapter: (enabled: boolean) => void;
  setIsOffline: (offline: boolean) => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileDrawerOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  theme: "dark",
  selectedLine: "WR",
  selectedStationCode: "DR",
  selectedDirection: "DOWN",
  selectedServiceType: "Fast",
  useDemoAdapter: false,
  isOffline: false,
  sidebarCollapsed: false,
  mobileDrawerOpen: false,
  setTheme: (theme) => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("railpulse-theme", theme);
      } catch {
        // Ignore storage errors in restricted contexts
      }
    }
    set({ theme });
  },
  toggleTheme: () =>
  set((state) => {
  const next: ThemeMode = state.theme === "dark" ? "light" : "dark";
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("railpulse-theme", next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }
  return { theme: next };
}),
setSelectedLine: (selectedLine) => set({ selectedLine }),
  setSelectedStationCode: (selectedStationCode) => set({ selectedStationCode }),
            setSelectedDirection: (selectedDirection) => set({ selectedDirection }),
              setSelectedServiceType: (selectedServiceType) => set({ selectedServiceType }),
                setUseDemoAdapter: (useDemoAdapter) => set({ useDemoAdapter }),
                  setIsOffline: (isOffline) => set({ isOffline }),
                    setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
                      toggleSidebarCollapsed: () =>
                        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
                        setMobileDrawerOpen: (mobileDrawerOpen) => set({ mobileDrawerOpen }),
}));
