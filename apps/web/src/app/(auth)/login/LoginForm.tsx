"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ApiClientError, loginRequestSchema } from "@stychco/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { AuthAlert, AuthSubmitButton } from "@/components/auth/AuthAlert";
import { AuthField } from "@/components/auth/AuthField";
import { PasswordField } from "@/components/auth/PasswordField";
import { useLogin } from "@/hooks/useAuth";
import { getAuthErrorMessage } from "@/lib/auth/auth-api";
import { getSafeRedirectPath } from "@/lib/auth/redirect";
import { setPendingVerificationEmail } from "@/lib/auth/transient-email";

type LoginFormValues = z.input<typeof loginRequestSchema>;

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const loginMutation = useLogin();
  const [serverError, setServerError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
    shouldFocusError: true,
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setNeedsVerification(false);

    try {
      await loginMutation.mutateAsync({
        email: values.email,
        password: values.password,
        rememberMe: Boolean(values.rememberMe),
      });

      const nextDestination = getSafeRedirectPath(searchParams.get("next"), "/");
      router.replace(nextDestination);
    } catch (error) {
      if (error instanceof ApiClientError && error.code === "EMAIL_NOT_VERIFIED") {
        setNeedsVerification(true);
        setPendingVerificationEmail(getValues("email"));
      }
      setServerError(getAuthErrorMessage(error, "Unable to sign in right now. Please try again."));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError ? (
        <AuthAlert tone="error">
          <p>{serverError}</p>
          {needsVerification ? (
            <p className="mt-2">
              <Link
                href="/check-email"
                className="font-medium underline underline-offset-4 transition-opacity duration-150 hover:opacity-75"
              >
                Resend verification email
              </Link>
            </p>
          ) : null}
        </AuthAlert>
      ) : null}

      <div className="space-y-5">
        <AuthField
          id="login-email"
          label="Email address"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <PasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register("password")}
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[13px] text-[var(--color-fg)] select-none">
          <input
            type="checkbox"
            className="h-4 w-4 rounded-[2px] border-[var(--color-border)] accent-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
            {...register("rememberMe")}
          />
          <span>Remember me</span>
        </label>

        <Link
          href="/forgot-password"
          className="inline-flex min-h-[44px] items-center text-[13px] text-[var(--color-muted-fg)] underline-offset-4 transition-colors duration-150 hover:text-[var(--color-primary)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-ring)]"
        >
          Forgot password?
        </Link>
      </div>

      <AuthSubmitButton isLoading={loginMutation.isPending} loadingText="Signing in">
        Sign in
      </AuthSubmitButton>
    </form>
  );
}
