import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Sign in — stych&co",
  description: "Sign in to access your stych&co account.",
};

export default function LoginPage() {
  return (
    <AuthSplitShell
      variant="sign-in"
      heading="Welcome back"
      subheading="Sign in to access your account."
      footer={
        <p className="text-[13px] text-[var(--color-muted-fg)]">
          New to stych&amp;co?{" "}
          <Link
            href="/register"
            className="font-medium text-[var(--color-primary)] underline underline-offset-4 transition-opacity duration-150 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-ring)]"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthSplitShell>
  );
}
