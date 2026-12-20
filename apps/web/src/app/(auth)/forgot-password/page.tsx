import type { Metadata } from "next";
import Link from "next/link";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot your password — stych&co",
  description: "Request instructions to reset your stych&co password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthSplitShell
      variant="recovery"
      heading="Forgot your password?"
      subheading="Enter your email and we'll send you instructions to reset your password."
      footer={
        <p className="text-[13px] text-[var(--color-muted-fg)]">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--color-primary)] underline underline-offset-4 transition-opacity duration-150 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-ring)]"
          >
            Back to sign in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthSplitShell>
  );
}
