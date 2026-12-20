import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a new password — stych&co",
  description: "Set a new password for your stych&co account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthSplitShell
      variant="recovery"
      heading="Choose a new password"
      subheading="Enter a strong new password for your stych&co account."
      footer={
        <p className="text-[13px] text-[var(--color-muted-fg)]">
          <Link
            href="/login"
            className="font-medium text-[var(--color-primary)] underline underline-offset-4 transition-opacity duration-150 hover:opacity-75"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
    </AuthSplitShell>
  );
}
