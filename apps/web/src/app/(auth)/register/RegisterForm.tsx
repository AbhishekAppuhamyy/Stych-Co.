"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { registerRequestSchema, type RegisterRequest } from "@stychco/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { AuthAlert, AuthSubmitButton } from "@/components/auth/AuthAlert";
import { AuthField } from "@/components/auth/AuthField";
import { PasswordField } from "@/components/auth/PasswordField";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { useRegister } from "@/hooks/useAuth";
import { getAuthErrorMessage } from "@/lib/auth/auth-api";
import { setPendingVerificationEmail } from "@/lib/auth/transient-email";

export function RegisterForm() {
  const router = useRouter();
  const registerMutation = useRegister();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<RegisterRequest>({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
    shouldFocusError: true,
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";

  const onSubmit = async (values: RegisterRequest) => {
    setServerError(null);
    try {
      await registerMutation.mutateAsync({
        email: values.email,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      // Pass email in memory only (never in URL query string)
      setPendingVerificationEmail(values.email);
      router.push("/check-email");
    } catch (error) {
      setServerError(
        getAuthErrorMessage(error, "Unable to create your account right now. Please try again."),
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      {serverError ? <AuthAlert tone="error">{serverError}</AuthAlert> : null}

      <div className="space-y-5">
        <AuthField
          id="register-email"
          label="Email address"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register("email")}
        />

        <div className="space-y-3">
          <PasswordField
            id="register-password"
            label="Password"
            autoComplete="new-password"
            placeholder="Minimum 15 characters"
            error={errors.password?.message}
            {...register("password")}
          />
          <PasswordRequirements value={passwordValue} />
        </div>

        <PasswordField
          id="register-confirm-password"
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
      </div>

      <AuthSubmitButton isLoading={registerMutation.isPending} loadingText="Creating account">
        Create account
      </AuthSubmitButton>
    </form>
  );
}
