/**
 * In-memory transient email handoff between /register and /check-email.
 * Never persists to browser storage and never places email addresses in URLs.
 */
let pendingVerificationEmail: string | null = null;

export function setPendingVerificationEmail(email: string): void {
  pendingVerificationEmail = email.trim();
}

export function getPendingVerificationEmail(): string | null {
  return pendingVerificationEmail;
}

export function clearPendingVerificationEmail(): void {
  pendingVerificationEmail = null;
}
