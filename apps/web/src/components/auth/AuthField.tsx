"use client";

import { forwardRef, type InputHTMLAttributes } from "react";

export interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string | undefined;
}

export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { id, label, error, hint, className = "", ...props },
  ref,
) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-[12px] font-medium tracking-[0.08em] text-[var(--color-fg)] uppercase"
      >
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={describedBy}
        className={`h-12 w-full rounded-[2px] border bg-[var(--color-surface)] px-3.5 text-[16px] text-[var(--color-fg)] placeholder:text-[var(--color-muted-fg)]/65 transition-colors duration-150 focus:border-[var(--color-primary)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-primary)] disabled:cursor-not-allowed disabled:bg-[var(--color-muted)] disabled:opacity-70 ${
          error ? "border-[var(--color-error)]" : "border-[var(--color-border)]"
        } ${className}`}
        {...props}
      />
      {hint && !error ? (
        <p id={hintId} className="text-[12px] leading-[1.5] text-[var(--color-muted-fg)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-[12px] leading-[1.5] text-[var(--color-error)]"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
});
