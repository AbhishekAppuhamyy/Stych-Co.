"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AuthAlert, AuthSubmitButton } from "@/components/auth/AuthAlert";
import { useVerifyEmail } from "@/hooks/useAuth";
import { getAuthErrorMessage } from "@/lib/auth/auth-api";

export function VerifyEmailPanel() {
  const searchParams = useSearchParams();
  const verifyMutation = useVerifyEmail();
  const [token, setToken] = useState<string | null>(() => searchParams.get("token"));
  const [verified, setVerified] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Immediately scrub sensitive token from the browser URL bar/history
  useEffect(() => {
    if (searchParams.get("token") && typeof window !== "undefined") {
      window.history.replaceState(null, "", "/verify-email");
    }
  }, [searchParams]);

  const handleConfirmVerification = async () => {
    if (!token || verifyMutation.isPending || verified) {
      return;
    }
    setErrorMessage(null);
    try {
      await verifyMutation.mutateAsync({ token });
      setVerified(true);
      setToken(null);
    } catch (error) {
      setErrorMessage(
        getAuthErrorMessage(
          error,
          "This verification link is invalid or has expired. Please request a new link.",
        ),
      );
    }
  };

  if (verified) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 className="font-display text-[28px] leading-[1.15] font-normal text-[var(--color-primary)]">
            Your email is verified
          </h2>
          <p className="text-[14px] leading-[1.6] text-[var(--color-muted-fg)]">
            Your account is now active. Sign in to continue to stych&amp;co.
          </p>
        </div>

        <AuthAlert tone="success">Email address confirmed successfully.</AuthAlert>

        <Link
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-[2px] bg-[var(--color-primary)] px-6 text-[12px] font-semibold tracking-[0.16em] text-[var(--color-primary-fg)] uppercase transition-colors duration-150 hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <AuthAlert tone="error">
          No verification link token was found. Open the link directly from your email or request a
          new verification email.
        </AuthAlert>

        <div className="space-y-3">
          <Link
            href="/check-email"
            className="inline-flex h-12 w-full items-center justify-center rounded-[2px] bg-[var(--color-primary)] px-6 text-[12px] font-semibold tracking-[0.16em] text-[var(--color-primary-fg)] uppercase transition-colors duration-150 hover:bg-[#2a2a2a]"
          >
            Request a new verification link
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] w-full items-center justify-center text-[13px] font-medium text-[var(--color-primary)] underline underline-offset-4"
          >
            Return to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-[14px] leading-[1.65] text-[var(--color-muted-fg)]">
        Select the button below to confirm your email address and activate your stych&amp;co
        account.
      </p>

      {errorMessage ? (
        <AuthAlert tone="error">
          <p>{errorMessage}</p>
          <p className="mt-2">
            <Link
              href="/check-email"
              className="font-medium underline underline-offset-4 transition-opacity duration-150 hover:opacity-75"
            >
              Request a new verification link
            </Link>
          </p>
        </AuthAlert>
      ) : null}

      <AuthSubmitButton
        type="button"
        onClick={handleConfirmVerification}
        isLoading={verifyMutation.isPending}
        loadingText="Verifying email"
      >
        Verify email address
      </AuthSubmitButton>
    </div>
  );
}
