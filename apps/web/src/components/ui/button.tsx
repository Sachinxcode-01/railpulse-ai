import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-(--rp-accent) text-(--rp-accent-foreground) hover:bg-(--rp-accent-hover) font-semibold shadow-(--rp-shadow-sm)",
  secondary:
  "border border-(--rp-border) bg-(--rp-surface) text-(--rp-text) hover:border-(--rp-accent) hover:bg-(--rp-surface-hover) font-semibold",
  outline:
    "border border-(--rp-accent)/45 bg-(--rp-accent-soft) text-(--rp-accent) hover:border-(--rp-accent) hover:bg-(--rp-accent)/20 font-semibold",
  ghost:
    "text-(--rp-text-muted) hover:bg-(--rp-surface) hover:text-(--rp-text) font-medium",
  danger:
    "bg-crowd-severe text-ice-white hover:opacity-90 font-semibold shadow-(--rp-shadow-sm)",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-xs",
  md: "min-h-10 px-4 text-sm",
  lg: "min-h-11 px-5 text-sm",
  icon: "h-10 w-10 p-0",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  children,
  ...props
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg transition-[background-color,border-color,color,transform,opacity] duration-150 enabled:cursor-pointer enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
