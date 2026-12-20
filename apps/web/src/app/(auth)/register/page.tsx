import type { Metadata } from "next";
import Link from "next/link";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = {
  title: "Create an account — stych&co",
  description: "Join stych&co for a more personal shopping experience.",
};

export default function RegisterPage() {
  return (
    <AuthSplitShell
      variant="register"
      heading="Create an account"
      subheading="Join stych&co for a more personal shopping experience."
      footer={
        <p className="text-[13px] text-[var(--color-muted-fg)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--color-primary)] underline underline-offset-4 transition-opacity duration-150 hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-ring)]"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthSplitShell>
  );
}
