"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { passwordSchema } from "@stychco/shared";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { AuthAlert, AuthSubmitButton } from "@/components/auth/AuthAlert";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { useResetPassword } from "@/hooks/useAuth";
import { getAuthErrorMessage } from "@/lib/auth/auth-api";

const resetFormSchema = z
  .object({
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Password confirmation is required"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetFormValues = z.infer<typeof resetFormSchema>;

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetMutation = useResetPassword();
  const [token, setToken] = useState<string | null>(() => searchParams.get("token"));
  const [serverError, setServerError] = useState<string | null>(null);

  // Immediately scrub reset token from browser URL bar/history
  useEffect(() => {
    if (searchParams.get("token") && typeof window !== "undefined") {
      window.history.replaceState(null, "", "/reset-password");
    }
  }, [searchParams]);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetFormSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
    shouldFocusError: true,
  });

  const newPasswordValue = useWatch({ control, name: "newPassword" }) ?? "";

  if (!token) {
    return (
      <div className="space-y-6">
        <AuthAlert tone="error">
          This password reset link is missing a valid token. Please request a new reset link.
        </AuthAlert>
        <Link
          href="/forgot-password"
          className="inline-flex h-12 w-full items-center justify-center rounded-[2px] bg-[var(--color-primary)] px-6 text-[12px] font-semibold tracking-[0.16em] text-[var(--color-primary-fg)] uppercase transition-colors duration-150 hover:bg-[#2a2a2a]"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  const onSubmit = async (values: ResetFormValues) => {
    setServerError(null);
    try {
      await resetMutation.mutateAsync({
        token,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      setToken(null);
      router.replace("/reset-password/success");
    } catch (error) {
      setServerError(
        getAuthErrorMessage(
          error,
          "This password reset link is invalid or has expired. Please request a new one.",
        ),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError ? (
        <AuthAlert tone="error">
          <p>{serverError}</p>
          <p className="mt-2">
            <Link
              href="/forgot-password"
              className="font-medium underline underline-offset-4 transition-opacity duration-150 hover:opacity-75"
            >
              Request a new reset link
            </Link>
          </p>
        </AuthAlert>
      ) : null}

      <div className="space-y-5">
        <div className="space-y-3">
          <PasswordField
            id="reset-new-password"
            label="New password"
            autoComplete="new-password"
            placeholder="Minimum 15 characters"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <PasswordRequirements value={newPasswordValue} />
        </div>

        <PasswordField
          id="reset-confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
      </div>

      <AuthSubmitButton isLoading={resetMutation.isPending} loadingText="Updating password">
        Reset password
      </AuthSubmitButton>
    </form>
  );
}
