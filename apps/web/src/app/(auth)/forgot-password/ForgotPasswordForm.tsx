"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { passwordResetRequestSchema, type PasswordResetRequest } from "@stychco/shared";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { AuthAlert, AuthSubmitButton } from "@/components/auth/AuthAlert";
import { AuthField } from "@/components/auth/AuthField";
import { useForgotPassword } from "@/hooks/useAuth";
import { getAuthErrorMessage } from "@/lib/auth/auth-api";

const COOLDOWN_SECONDS = 60;

export function ForgotPasswordForm() {
  const forgotMutation = useForgotPassword();
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState<number>(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordResetRequest>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: "" },
    shouldFocusError: true,
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const onSubmit = async (values: PasswordResetRequest) => {
    setErrorMessage(null);
    setSubmittedMessage(null);
    try {
      const res = await forgotMutation.mutateAsync({ email: values.email });
      setSubmittedMessage(res.message);
      setCooldown(COOLDOWN_SECONDS);
    } catch (error) {
      setErrorMessage(
        getAuthErrorMessage(error, "Unable to process your request right now. Please try again."),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {submittedMessage ? <AuthAlert tone="success">{submittedMessage}</AuthAlert> : null}
      {errorMessage ? <AuthAlert tone="error">{errorMessage}</AuthAlert> : null}

      <AuthField
        id="forgot-email"
        label="Email address"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        error={errors.email?.message}
        {...register("email")}
      />

      <AuthSubmitButton
        isLoading={forgotMutation.isPending}
        loadingText="Sending reset link"
        disabled={cooldown > 0}
      >
        {cooldown > 0 ? `Resend available in ${cooldown}s` : "Send reset link"}
      </AuthSubmitButton>
    </form>
  );
}
