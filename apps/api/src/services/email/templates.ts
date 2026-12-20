import type { RenderedEmail } from "./email.types.js";

/**
 * Escapes HTML special characters to prevent HTML/script injection in email clients.
 */
export function escapeHtml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildTrustedFrontendUrl(
  trustedOrigin: string,
  pathname: string,
  params?: Record<string, string>,
): string {
  const url = new URL(pathname, trustedOrigin);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}

function renderEditorialLayout(params: {
  preheader: string;
  heading: string;
  bodyParagraphs: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  expirationNote?: string;
  securityNote: string;
}): string {
  const escapedHeading = escapeHtml(params.heading);
  const escapedPreheader = escapeHtml(params.preheader);
  const bodyHtml = params.bodyParagraphs
    .map(
      (p) =>
        `<p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#262626;">${escapeHtml(p)}</p>`,
    )
    .join("");

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;">
        <tr>
          <td style="background-color:#0a0a0a;border-radius:2px;">
            <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;padding:14px 28px;font-size:13px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#ffffff;text-decoration:none;">
              ${escapeHtml(params.ctaLabel)}
            </a>
          </td>
        </tr>
      </table>
      <p style="margin:0 0 16px 0;font-size:12px;line-height:1.6;color:#737373;word-break:break-all;">
        If the button above does not work, copy and paste this link into your browser:<br />
        <a href="${escapeHtml(params.ctaUrl)}" style="color:#0a0a0a;text-decoration:underline;">${escapeHtml(params.ctaUrl)}</a>
      </p>`
      : "";

  const expirationHtml = params.expirationNote
    ? `<p style="margin:0 0 16px 0;font-size:13px;line-height:1.6;color:#525252;">${escapeHtml(params.expirationNote)}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapedHeading} — stych&amp;co</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0a0a0a;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapedPreheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f5f4;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e5e5e5;">
          <tr>
            <td style="padding:36px 40px 24px 40px;border-bottom:1px solid #f0f0f0;">
              <div style="font-size:20px;font-weight:700;letter-spacing:0.18em;text-transform:lowercase;color:#0a0a0a;">
                stych&amp;co
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 40px;">
              <h1 style="margin:0 0 20px 0;font-size:22px;font-weight:500;letter-spacing:-0.01em;color:#0a0a0a;">
                ${escapedHeading}
              </h1>
              ${bodyHtml}
              ${ctaHtml}
              ${expirationHtml}
              <hr style="border:none;border-top:1px solid #ececec;margin:28px 0 20px 0;" />
              <p style="margin:0;font-size:12px;line-height:1.6;color:#737373;">
                ${escapeHtml(params.securityNote)}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px 28px 40px;background-color:#fafafa;border-top:1px solid #f0f0f0;">
              <p style="margin:0;font-size:11px;letter-spacing:0.06em;text-transform:uppercase;color:#737373;">
                stych&amp;co &middot; Account Security Notification
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailVerificationTemplate(params: {
  from: string;
  to: string;
  storefrontUrl: string;
  token: string;
  expiresInHours: number;
}): RenderedEmail {
  const verifyUrl = buildTrustedFrontendUrl(params.storefrontUrl, "/verify-email", {
    token: params.token,
  });
  const expirationNote = `This verification link expires in ${params.expiresInHours} hours and can only be used once.`;
  const securityNote =
    "If you did not create a stych&co account, you can safely ignore this email. No account will be activated without verification.";

  return {
    kind: "email_verification",
    from: params.from,
    to: params.to,
    subject: "Verify your email — stych&co",
    html: renderEditorialLayout({
      preheader: "Confirm your email address to activate your stych&co account.",
      heading: "Verify your email address",
      bodyParagraphs: [
        "Thank you for registering with stych&co.",
        "Please confirm your email address using the button below to activate your account.",
      ],
      ctaLabel: "Verify Email",
      ctaUrl: verifyUrl,
      expirationNote,
      securityNote,
    }),
    text: [
      "stych&co — Verify your email address",
      "",
      "Thank you for registering with stych&co.",
      "Please confirm your email address using the link below to activate your account:",
      "",
      verifyUrl,
      "",
      expirationNote,
      securityNote,
    ].join("\n"),
  };
}

export function renderPasswordResetTemplate(params: {
  from: string;
  to: string;
  storefrontUrl: string;
  token: string;
  expiresInMinutes: number;
}): RenderedEmail {
  const resetUrl = buildTrustedFrontendUrl(params.storefrontUrl, "/reset-password", {
    token: params.token,
  });
  const expirationNote = `This password reset link expires in ${params.expiresInMinutes} minutes and can only be used once.`;
  const securityNote =
    "If you did not request a password reset, you can safely ignore this email. Your existing password will remain unchanged.";

  return {
    kind: "password_reset",
    from: params.from,
    to: params.to,
    subject: "Reset your password — stych&co",
    html: renderEditorialLayout({
      preheader: "Use this single-use link to reset your stych&co password.",
      heading: "Reset your password",
      bodyParagraphs: [
        "We received a request to reset the password for your stych&co account.",
        "Select the button below to choose a new password. All existing active sessions will be signed out once your password is updated.",
      ],
      ctaLabel: "Reset Password",
      ctaUrl: resetUrl,
      expirationNote,
      securityNote,
    }),
    text: [
      "stych&co — Reset your password",
      "",
      "We received a request to reset the password for your stych&co account.",
      "Open the link below to choose a new password:",
      "",
      resetUrl,
      "",
      expirationNote,
      securityNote,
    ].join("\n"),
  };
}

export function renderPasswordChangedTemplate(params: {
  from: string;
  to: string;
  changedAtUtc: string;
}): RenderedEmail {
  const securityNote =
    "If you did not authorize this change, reset your password immediately and review your active sessions.";

  return {
    kind: "password_changed",
    from: params.from,
    to: params.to,
    subject: "Your password has been changed — stych&co",
    html: renderEditorialLayout({
      preheader: "Your stych&co account password was recently updated.",
      heading: "Your password has been changed",
      bodyParagraphs: [
        `The password for your stych&co account was updated on ${params.changedAtUtc}.`,
        "For your protection, active sessions on other devices have been signed out.",
      ],
      securityNote,
    }),
    text: [
      "stych&co — Your password has been changed",
      "",
      `The password for your stych&co account was updated on ${params.changedAtUtc}.`,
      "For your protection, active sessions on other devices have been signed out.",
      "",
      securityNote,
    ].join("\n"),
  };
}
