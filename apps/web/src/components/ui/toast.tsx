"use client";

import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export type ToastVariant = "info" | "success" | "warning" | "error";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastItem extends Required<Pick<ToastInput, "title" | "variant">> {
  id: string;
  description?: string;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

const VARIANT_META: Record<
  ToastVariant,
  { icon: typeof Info; border: string; accent: string }
> = {
  info: {
    icon: Info,
    border: "border-(--rp-accent)/45",
    accent: "text-(--rp-accent)",
  },
  success: {
    icon: CheckCircle2,
    border: "border-crowd-low/45",
    accent: "text-crowd-low",
  },
  warning: {
    icon: AlertTriangle,
    border: "border-crowd-moderate/45",
    accent: "text-crowd-moderate",
  },
  error: {
    icon: ShieldAlert,
    border: "border-crowd-severe/45",
    accent: "text-crowd-severe",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counterRef = useRef(0);
  const reducedMotion = useReducedMotion();

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({ title, description, variant = "info", durationMs = 4500 }: ToastInput) => {
      counterRef.current += 1;
      const id = `rp-toast-${counterRef.current}`;
      const item: ToastItem = {
        id,
        title,
        variant,
        ...(description !== undefined ? { description } : {}),
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      if (durationMs > 0) {
        window.setTimeout(() => dismiss(id), durationMs);
      }
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 lg:bottom-5"
      >
        <AnimatePresence>
          {toasts.map((item) => {
            const meta = VARIANT_META[item.variant];
            const Icon = meta.icon;
            return (
              <motion.div
                key={item.id}
                role={item.variant === "error" ? "alert" : "status"}
                initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                {...(reducedMotion ? {} : { exit: { opacity: 0, y: 8, scale: 0.96 } })}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 400, damping: 30 }
                }
                className={cn(
                  "pointer-events-auto flex items-start gap-3 rounded-xl border bg-(--rp-bg-elevated) p-3.5 shadow-(--rp-shadow-lg)",
                  meta.border,
                )}
              >
                <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", meta.accent)} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-(--rp-text)">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-(--rp-text-muted)">{item.description}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="cursor-pointer rounded-md p-1 text-(--rp-text-muted) transition-colors hover:bg-(--rp-surface) hover:text-(--rp-text)"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
