import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Label } from "./Inputs";
import { Spinner } from "./Spinner";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "success" | "warning" | "error";
}

const badgeStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-[var(--color-primary)] text-[var(--color-primary-fg)]",
  secondary: "bg-[var(--color-secondary)] text-[var(--color-secondary-fg)]",
  success: "bg-[var(--color-success-bg)] text-[var(--color-success)]",
  warning: "bg-[var(--color-warning-bg)] text-[var(--color-warning)]",
  error: "bg-[var(--color-error-bg)] text-[var(--color-error)]",
};

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        badgeStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Separator({ className, ...props }: HTMLAttributes<HTMLHRElement>) {
  return <hr className={cn("my-4 border-t border-[var(--color-border)]", className)} {...props} />;
}

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-[var(--radius-md)] bg-[var(--color-muted)]", className)}
      {...props}
    />
  );
}

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: "info" | "success" | "warning" | "error";
  title?: string;
}

const alertStyles: Record<NonNullable<AlertProps["variant"]>, string> = {
  info: "border-[var(--color-border)] bg-[var(--color-muted)] text-[var(--color-fg)]",
  success: "border-[var(--color-success)] bg-[var(--color-success-bg)] text-[var(--color-success)]",
  warning: "border-[var(--color-warning)] bg-[var(--color-warning-bg)] text-[var(--color-warning)]",
  error: "border-[var(--color-error)] bg-[var(--color-error-bg)] text-[var(--color-error)]",
};

export function Alert({ className, variant = "info", title, children, ...props }: AlertProps) {
  return (
    <div
      role={variant === "error" || variant === "warning" ? "alert" : "status"}
      className={cn(
        "rounded-[var(--radius-md)] border p-4 text-sm",
        alertStyles[variant],
        className,
      )}
      {...props}
    >
      {title ? <p className="mb-1 font-semibold">{title}</p> : null}
      <div>{children}</div>
    </div>
  );
}

export interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function FormField({ id, label, hint, error, required, children }: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-[var(--color-error)]">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="text-xs text-[var(--color-muted-fg)]">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border)] p-8 text-center">
      <h2 className="text-base font-semibold text-[var(--color-fg)]">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-md text-sm text-[var(--color-muted-fg)]">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingState({ label = "Loading content..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 p-8 text-sm text-[var(--color-muted-fg)]"
    >
      <Spinner label={label} className="h-6 w-6" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message = "Unable to load this section right now.",
  action,
}: {
  title?: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <Alert variant="error" title={title}>
      <p>{message}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </Alert>
  );
}
