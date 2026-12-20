import type { ButtonHTMLAttributes, ReactNode } from "react";

export interface AuthAlertProps {
  tone: "error" | "success" | "info";
  children: ReactNode;
}

const TONE_STYLES: Record<AuthAlertProps["tone"], string> = {
  error: "border-[var(--color-error)]/35 bg-[var(--color-error-bg)] text-[var(--color-error)]",
  success:
    "border-[var(--color-success)]/35 bg-[var(--color-success-bg)] text-[var(--color-success)]",
  info: "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-fg)]",
};

export function AuthAlert({ tone, children }: Readonly<AuthAlertProps>) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={tone === "error" ? "assertive" : "polite"}
      className={`rounded-[2px] border px-4 py-3 text-[13px] leading-[1.55] ${TONE_STYLES[tone]}`}
    >
      {children}
    </div>
  );
}

export interface AuthSubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
}

export function AuthSubmitButton({
  children,
  isLoading = false,
  loadingText,
  disabled,
  className = "",
  ...props
}: Readonly<AuthSubmitButtonProps>) {
  return (
    <button
      type="submit"
      disabled={disabled || isLoading}
      aria-busy={isLoading ? "true" : "false"}
      className={`inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-[2px] bg-[var(--color-primary)] px-6 text-[12px] font-semibold tracking-[0.16em] text-[var(--color-primary-fg)] uppercase transition-colors duration-150 hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] disabled:cursor-not-allowed disabled:opacity-55 ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-[1.5px] border-white/35 border-t-white"
          />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
