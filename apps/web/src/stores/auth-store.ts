"use client";

import { create } from "zustand";
import type { AuthSessionResponse, AuthUserProfile } from "@railpulse/contracts";

const STORAGE_KEY = "railpulse-auth-session";

interface AuthState {
  session: AuthSessionResponse | null;
  hydrated: boolean;
  hydrate: () => void;
  setSession: (session: AuthSessionResponse) => void;
  updateUser: (user: AuthUserProfile) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  hydrated: false,
  hydrate: () => {
    if (typeof window === "undefined") {
      set({ hydrated: true });
      return;
    }
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthSessionResponse;
        set({ session: parsed, hydrated: true });
        return;
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
    set({ hydrated: true });
  },
  setSession: (session) => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage errors
      }
    }
    set({ session, hydrated: true });
  },
  updateUser: (user) =>
    set((state) => {
      if (!state.session) return state;
      const updated: AuthSessionResponse = { ...state.session, user };
      if (typeof window !== "undefined") {
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage errors
        }
      }
      return { session: updated };
    }),
  clearSession: () => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    set({ session: null });
  },
}));
