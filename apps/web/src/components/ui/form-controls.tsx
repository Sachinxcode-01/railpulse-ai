"use client";

import { Check, ChevronDown } from "lucide-react";
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
}: FormFieldProps) {
  const autoId = useId();
  const fieldId = htmlFor ?? autoId;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={fieldId}
        className="flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-(--rp-text-muted)"
      >
        <span>{label}</span>
        {required && (
          <span className="text-crowd-severe" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs font-medium text-crowd-severe">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-(--rp-text-subtle)">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

export function Input({
  className,
  hasError = false,
  leftIcon,
  rightElement,
  ...props
}: InputProps) {
  return (
    <div className="relative flex items-center">
      {leftIcon && (
        <span
          className="pointer-events-none absolute left-3 text-(--rp-text-muted)"
          aria-hidden="true"
        >
          {leftIcon}
        </span>
      )}
      <input
        aria-invalid={hasError || undefined}
        className={cn(
          "min-h-10 w-full rounded-lg border bg-(--rp-surface) px-3 py-2 text-sm text-(--rp-text) placeholder:text-(--rp-text-subtle) transition-colors focus:border-(--rp-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          hasError ? "border-crowd-severe" : "border-(--rp-border)",
          leftIcon ? "pl-9" : undefined,
          rightElement ? "pr-10" : undefined,
          className,
        )}
        {...props}
      />
      {rightElement && <div className="absolute right-2 flex items-center">{rightElement}</div>}
    </div>
  );
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export function Select({ className, hasError = false, children, ...props }: SelectProps) {
  return (
    <div className="relative">
      <select
        aria-invalid={hasError || undefined}
        className={cn(
          "min-h-10 w-full cursor-pointer appearance-none rounded-lg border bg-(--rp-surface) py-2 pl-3 pr-9 text-sm text-(--rp-text) transition-colors focus:border-(--rp-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          hasError ? "border-crowd-severe" : "border-(--rp-border)",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-(--rp-text-muted)"
        aria-hidden="true"
      />
    </div>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export function Textarea({ className, hasError = false, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={hasError || undefined}
      className={cn(
        "min-h-24 w-full rounded-lg border bg-(--rp-surface) px-3 py-2 text-sm text-(--rp-text) placeholder:text-(--rp-text-subtle) transition-colors focus:border-(--rp-accent) focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        hasError ? "border-crowd-severe" : "border-(--rp-border)",
        className,
      )}
      {...props}
    />
  );
}

export interface CheckboxProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "flex min-h-10 cursor-pointer items-start gap-3 rounded-lg p-1.5 transition-colors hover:bg-(--rp-surface)/60",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onCheckedChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className={cn(
            "flex h-5 w-5 items-center justify-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-(--rp-accent)",
            checked
              ? "border-(--rp-accent) bg-(--rp-accent) text-(--rp-accent-foreground)"
              : "border-(--rp-border-strong) bg-(--rp-surface)",
          )}
        >
          {checked && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
        </span>
      </span>
      <span className="space-y-0.5">
        <span className="block text-sm font-medium text-(--rp-text)">{label}</span>
        {description && (
          <span className="block text-xs text-(--rp-text-muted)">{description}</span>
        )}
      </span>
    </label>
  );
}

export interface SwitchProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
}: SwitchProps) {
  const autoId = useId();
  const switchId = id ?? autoId;

  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <div className="space-y-0.5">
        <label
          htmlFor={switchId}
          className="block cursor-pointer text-sm font-medium text-(--rp-text)"
        >
          {label}
        </label>
        {description && (
          <p className="text-xs text-(--rp-text-muted)">{description}</p>
        )}
      </div>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50",
          checked
            ? "border-(--rp-accent) bg-(--rp-accent)"
            : "border-(--rp-border-strong) bg-(--rp-surface)",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block h-4 w-4 rounded-full shadow-sm transition-transform duration-150",
            checked
              ? "translate-x-6 bg-(--rp-accent-foreground)"
              : "translate-x-1 bg-(--rp-text-muted)",
          )}
        />
      </button>
    </div>
  );
}
