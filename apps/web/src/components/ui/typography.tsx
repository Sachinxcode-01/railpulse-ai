import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type HeadingLevel = "h1" | "h2" | "h3" | "h4";

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel;
  size?: "display" | "xl" | "lg" | "md" | "sm";
}

const HEADING_SIZES = {
  display: "font-display text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl",
  xl: "font-display text-2xl font-bold tracking-tight sm:text-3xl",
  lg: "font-display text-xl font-bold tracking-tight sm:text-2xl",
  md: "font-display text-lg font-semibold tracking-tight",
  sm: "font-display text-base font-semibold tracking-tight",
} as const;

const DEFAULT_SIZE_FOR_LEVEL: Record<HeadingLevel, keyof typeof HEADING_SIZES> = {
  h1: "xl",
  h2: "lg",
  h3: "md",
  h4: "sm",
};

export function Heading({ as = "h2", size, className, ...props }: HeadingProps) {
  const Tag = as;
  const resolvedSize = size ?? DEFAULT_SIZE_FOR_LEVEL[as];
  return <Tag className={cn("text-(--rp-text)", HEADING_SIZES[resolvedSize], className)} {...props} />;
}

export type TextVariant = "body" | "body-sm" | "muted" | "subtle" | "caption" | "devanagari";

export interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  variant?: TextVariant;
}

const TEXT_VARIANTS: Record<TextVariant, string> = {
  body: "text-base leading-relaxed text-(--rp-text)",
  "body-sm": "text-sm leading-relaxed text-(--rp-text)",
  muted: "text-sm leading-relaxed text-(--rp-text-muted)",
  subtle: "text-xs leading-normal text-(--rp-text-subtle)",
  caption: "text-xs leading-normal text-(--rp-text-muted)",
  devanagari: "font-[family-name:var(--font-devanagari)] text-sm text-(--rp-text-muted)",
};

export function Text({ variant = "body", className, ...props }: TextProps) {
  return <p className={cn(TEXT_VARIANTS[variant], className)} {...props} />;
}

export interface MonoLabelProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "label" | "kpi" | "code";
}

const MONO_VARIANTS = {
  label: "font-mono text-[11px] font-medium uppercase tracking-wider text-(--rp-text-muted)",
  kpi: "font-mono text-2xl font-bold tabular-nums tracking-tight text-(--rp-text)",
  code: "font-mono text-xs tabular-nums text-(--rp-accent)",
} as const;

export function MonoLabel({ variant = "label", className, ...props }: MonoLabelProps) {
  return <span className={cn(MONO_VARIANTS[variant], className)} {...props} />;
}
