"use client";

import type {
  LoginRequest,
  PasswordResetConfirm,
  PasswordResetRequest,
  RegisterRequest,
  ResendVerificationRequest,
  VerifyEmailRequest,
} from "@stychco/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  confirmPasswordReset,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
  requestPasswordReset,
  resendVerificationEmail,
  verifyEmailAddress,
} from "@/lib/auth/auth-api";
import { clearCsrfToken } from "@/lib/auth/csrf";
import { queryKeys } from "@/lib/query-keys";

export function useCurrentUser(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: fetchCurrentUser,
    retry: false,
    staleTime: 60_000,
    enabled: options?.enabled ?? true,
  });
}

export function useAuth() {
  const query = useCurrentUser();
  return {
    user: query.data?.user ?? null,
    session: query.data?.session ?? null,
    isAuthenticated: Boolean(query.data?.user),
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: query.refetch,
  };
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginRequest) => loginAccount(input),
    retry: false,
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.auth.me(), data);
    },
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterRequest) => registerAccount(input),
    retry: false,
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => logoutAccount(),
    retry: false,
    onSettled: () => {
      clearCsrfToken();
      queryClient.setQueryData(queryKeys.auth.me(), null);
      queryClient.removeQueries({ queryKey: queryKeys.auth.sessions() });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: PasswordResetRequest) => requestPasswordReset(input),
    retry: false,
  });
}

export function useResetPassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PasswordResetConfirm) => confirmPasswordReset(input),
    retry: false,
    onSuccess: () => {
      // Clear any cached customer session data; do not auto-login after password reset
      clearCsrfToken();
      queryClient.setQueryData(queryKeys.auth.me(), null);
      queryClient.removeQueries({ queryKey: queryKeys.auth.all() });
    },
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (input: VerifyEmailRequest) => verifyEmailAddress(input),
    retry: false,
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: (input: ResendVerificationRequest) => resendVerificationEmail(input),
    retry: false,
  });
}
