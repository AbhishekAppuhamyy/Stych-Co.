import type { Metadata } from "next";
import Link from "next/link";
import { AuthAlert } from "@/components/auth/AuthAlert";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";

export const metadata: Metadata = {
  title: "Password updated — stych&co",
  description: "Your stych&co password has been updated.",
};

export default function ResetPasswordSuccessPage() {
  return (
    <AuthSplitShell
      variant="recovery"
      heading="Password updated"
      subheading="Your password has been changed. Sign in with your new password to continue."
    >
      <div className="space-y-6">
        <AuthAlert tone="success">
          For your security, all previous active sessions have been signed out.
        </AuthAlert>

        <Link
          href="/login"
          className="inline-flex h-12 w-full items-center justify-center rounded-[2px] bg-[var(--color-primary)] px-6 text-[12px] font-semibold tracking-[0.16em] text-[var(--color-primary-fg)] uppercase transition-colors duration-150 hover:bg-[#2a2a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
        >
          Back to sign in
        </Link>
      </div>
    </AuthSplitShell>
  );
}
