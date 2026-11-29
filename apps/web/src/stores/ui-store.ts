"use client";

import { create } from "zustand";
import type { RailwayLineId } from "@railpulse/constants";

export type ThemeMode = "dark" | "light";

interface UiState {
  theme: ThemeMode;
  selectedLine: RailwayLineId;
  selectedStationCode: string;
  isOffline: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setSelectedLine: (line: RailwayLineId) => void;
  setSelectedStationCode: (code: string) => void;
  setIsOffline: (offline: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  theme: "dark",
  selectedLine: "WR",
  selectedStationCode: "DR",
  isOffline: false,
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
  setSelectedLine: (selectedLine) => set({ selectedLine }),
  setSelectedStationCode: (selectedStationCode) => set({ selectedStationCode }),
  setIsOffline: (isOffline) => set({ isOffline }),
}));
