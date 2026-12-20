"use client";

import { Eye, EyeOff } from "lucide-react";
import { forwardRef, useState, type InputHTMLAttributes } from "react";

export interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  id: string;
  label: string;
  error?: string | undefined;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField({ id, label, error, className = "", ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const errorId = `${id}-error`;

    return (
      <div className="space-y-2">
        <label
          htmlFor={id}
          className="block text-[12px] font-medium tracking-[0.08em] text-[var(--color-fg)] uppercase"
        >
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={id}
            type={visible ? "text" : "password"}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={error ? errorId : undefined}
            className={`h-12 w-full rounded-[2px] border bg-[var(--color-surface)] pr-12 pl-3.5 text-[16px] text-[var(--color-fg)] placeholder:text-[var(--color-muted-fg)]/65 transition-colors duration-150 focus:border-[var(--color-primary)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-primary)] disabled:cursor-not-allowed disabled:bg-[var(--color-muted)] disabled:opacity-70 ${
              error ? "border-[var(--color-error)]" : "border-[var(--color-border)]"
            } ${className}`}
            {...props}
          />
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--color-muted-fg)] transition-colors duration-150 hover:text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-ring)]"
          >
            {visible ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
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
  },
);
