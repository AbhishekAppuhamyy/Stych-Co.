"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { resendVerificationRequestSchema, type ResendVerificationRequest } from "@stychco/shared";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { AuthAlert, AuthSubmitButton } from "@/components/auth/AuthAlert";
import { AuthField } from "@/components/auth/AuthField";
import { useResendVerification } from "@/hooks/useAuth";
import { getAuthErrorMessage } from "@/lib/auth/auth-api";
import {
  clearPendingVerificationEmail,
  getPendingVerificationEmail,
  setPendingVerificationEmail,
} from "@/lib/auth/transient-email";

const COOLDOWN_SECONDS = 60;

export function CheckEmailPanel() {
  const [knownEmail, setKnownEmail] = useState<string | null>(() => getPendingVerificationEmail());
  const [editingEmail, setEditingEmail] = useState<boolean>(() => !getPendingVerificationEmail());
  const [cooldown, setCooldown] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const resendMutation = useResendVerification();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResendVerificationRequest>({
    resolver: zodResolver(resendVerificationRequestSchema),
    defaultValues: { email: knownEmail ?? "" },
    shouldFocusError: true,
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const sendForEmail = async (email: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await resendMutation.mutateAsync({ email });
      setPendingVerificationEmail(email);
      setKnownEmail(email);
      setEditingEmail(false);
      setStatusMessage(res.message);
      setCooldown(COOLDOWN_SECONDS);
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, "Unable to resend verification email right now."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 text-[14px] leading-[1.65] text-[var(--color-muted-fg)]">
        <p>
          We&apos;ve sent a verification link{" "}
          {knownEmail && !editingEmail ? (
            <>
              to <span className="font-medium text-[var(--color-fg)]">{knownEmail}</span>.
            </>
          ) : (
            "to your email address."
          )}
        </p>
        <p>
          Open the link in your inbox to confirm your address. The link expires after 24 hours and
          can only be used once.
        </p>
      </div>

      {statusMessage ? <AuthAlert tone="success">{statusMessage}</AuthAlert> : null}
      {errorMessage ? <AuthAlert tone="error">{errorMessage}</AuthAlert> : null}

      {editingEmail || !knownEmail ? (
        <form
          onSubmit={handleSubmit((values) => sendForEmail(values.email))}
          noValidate
          className="space-y-4"
        >
          <AuthField
            id="check-email-address"
            label="Email address"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
          <AuthSubmitButton
            isLoading={resendMutation.isPending}
            loadingText="Sending"
            disabled={cooldown > 0}
          >
            {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend verification email"}
          </AuthSubmitButton>
        </form>
      ) : (
        <div className="space-y-3">
          <AuthSubmitButton
            type="button"
            onClick={() => sendForEmail(knownEmail)}
            isLoading={resendMutation.isPending}
            loadingText="Sending"
            disabled={cooldown > 0}
          >
            {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend verification email"}
          </AuthSubmitButton>

          <button
            type="button"
            onClick={() => {
              clearPendingVerificationEmail();
              setEditingEmail(true);
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[2px] border border-[var(--color-border)] px-4 text-[12px] font-medium tracking-[0.12em] text-[var(--color-fg)] uppercase transition-colors duration-150 hover:border-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
          >
            Use a different email address
          </button>
        </div>
      )}

      <div className="pt-2">
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[var(--color-primary)] underline underline-offset-4 transition-opacity duration-150 hover:opacity-75"
        >
          Return to sign in
        </Link>
      </div>
    </div>
  );
}
