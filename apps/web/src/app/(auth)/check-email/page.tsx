import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { CheckEmailPanel } from "./CheckEmailPanel";

export const metadata: Metadata = {
  title: "Check your email — stych&co",
  description: "Verify your email address to activate your stych&co account.",
};

export default function CheckEmailPage() {
  return (
    <AuthSplitShell variant="register" heading="Check your email">
      <CheckEmailPanel />
    </AuthSplitShell>
  );
}
