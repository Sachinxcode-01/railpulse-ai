import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

  export type CardVariant = "elevated" | "surface" | "glass" | "interactive" | "accent";

  export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    variant?: CardVariant;
  }

  const CARD_VARIANTS: Record<CardVariant, string> = {
    elevated:
      "border border-(--rp-border) bg-(--rp-bg-elevated) shadow-(--rp-shadow-sm)",
    surface:
      "border border-(--rp-border) bg-(--rp-surface)",
    glass:
      "border border-(--rp-border) bg-(--rp-bg-elevated)/85 backdrop-blur-md shadow-(--rp-shadow-md)",
    interactive:
      "border border-(--rp-border) bg-(--rp-bg-elevated) shadow-(--rp-shadow-sm) transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-(--rp-accent)/60 hover:shadow-(--rp-shadow-glow)",
    accent:
      "border border-(--rp-accent)/40 bg-(--rp-accent-soft) shadow-(--rp-shadow-sm)",
  };

  export function Card({ className, variant = "elevated", ...props }: CardProps) {
    return (
      <div
        className={cn("rounded-xl text-(--rp-text)", CARD_VARIANTS[variant], className)}
        {...props}
      />
    );
  }

  export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("flex flex-col space-y-1.5 p-5", className)} {...props} />;
  }

  export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
    return (
      <h3
        className={cn("font-display text-base font-semibold tracking-tight text-(--rp-text)", className)}
        {...props}
      />
    );
  }

  export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
    return <p className={cn("text-xs leading-relaxed text-(--rp-text-muted)", className)} {...props} />;
  }

  export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("p-5 pt-0", className)} {...props} />;
  }

  export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-3 border-t border-(--rp-border) px-5 py-3.5",
          className,
        )}
        {...props}
      />
    );
  }

  export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
      <div
        className={cn(
          "rounded-lg border border-(--rp-border) bg-(--rp-surface) p-4 text-(--rp-text)",
          className,
        )}
        {...props}
      />
    );
  }
