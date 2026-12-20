import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { VerifyEmailPanel } from "./VerifyEmailPanel";

export const metadata: Metadata = {
  title: "Verify your email — stych&co",
  description: "Confirm your email address for your stych&co account.",
};

export default function VerifyEmailPage() {
  return (
    <AuthSplitShell variant="register" heading="Verify your email">
      <Suspense fallback={null}>
        <VerifyEmailPanel />
      </Suspense>
    </AuthSplitShell>
  );
}
