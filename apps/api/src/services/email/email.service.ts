import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type { Logger } from "pino";
import type { EnvConfig } from "../../config/env.js";
import type { EmailDeliveryResult, EmailProvider, RenderedEmail } from "./email.types.js";
import {
  renderEmailVerificationTemplate,
  renderPasswordChangedTemplate,
  renderPasswordResetTemplate,
} from "./templates.js";

/**
 * Production email provider backed by the approved Resend HTTP API
 * using Node.js native fetch (no additional third-party SDK bloat).
 */
export class ResendEmailProvider implements EmailProvider {
  public readonly name = "resend" as const;

  constructor(
    private readonly apiKey: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async send(message: RenderedEmail): Promise<EmailDeliveryResult> {
    const response = await this.fetchFn("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: message.from,
        to: [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });

    if (!response.ok) {
      throw new Error(`Resend API responded with HTTP ${response.status}`);
    }

    const body = (await response.json()) as { id?: string };
    return {
      delivered: true,
      provider: "resend",
      ...(body.id ? { messageId: body.id } : {}),
    };
  }
}

/**
 * Local development email provider that writes HTML and plain-text previews
 * to gitignored `tmp/emails/` without ever logging raw verification/reset tokens.
 */
export class LocalEmailProvider implements EmailProvider {
  public readonly name = "local" as const;

  constructor(private readonly outputDir: string = path.resolve(process.cwd(), "tmp", "emails")) {}

  async send(message: RenderedEmail): Promise<EmailDeliveryResult> {
    await fs.mkdir(this.outputDir, { recursive: true });
    const stamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
    const id = crypto.randomBytes(6).toString("hex");
    const baseName = `${stamp}_${message.kind}_${id}`;
    const htmlPath = path.join(this.outputDir, `${baseName}.html`);
    const textPath = path.join(this.outputDir, `${baseName}.txt`);

    await Promise.all([
      fs.writeFile(htmlPath, message.html, "utf8"),
      fs.writeFile(
        textPath,
        `To: ${message.to}\nFrom: ${message.from}\nSubject: ${message.subject}\n\n${message.text}\n`,
        "utf8",
      ),
    ]);

    return {
      delivered: true,
      provider: "local",
      messageId: id,
      previewPath: htmlPath,
    };
  }
}

/**
 * Deterministic in-memory provider used during automated testing so tests never
 * dispatch real external emails.
 */
export class InMemoryTestEmailProvider implements EmailProvider {
  public readonly name = "test" as const;
  public readonly sent: RenderedEmail[] = [];
  public shouldFail = false;

  async send(message: RenderedEmail): Promise<EmailDeliveryResult> {
    if (this.shouldFail) {
      throw new Error("Simulated email provider failure");
    }
    this.sent.push(message);
    return {
      delivered: true,
      provider: "test",
      messageId: `test-${this.sent.length}`,
    };
  }

  clear(): void {
    this.sent.length = 0;
    this.shouldFail = false;
  }
}

export class EmailService {
  constructor(
    private readonly provider: EmailProvider,
    private readonly config: {
      from: string;
      storefrontUrl: string;
      emailVerificationTtlHours: number;
      passwordResetTtlMinutes: number;
    },
    private readonly logger?: Logger,
  ) {}

  async sendEmailVerification(to: string, rawToken: string): Promise<EmailDeliveryResult> {
    const rendered = renderEmailVerificationTemplate({
      from: this.config.from,
      to,
      storefrontUrl: this.config.storefrontUrl,
      token: rawToken,
      expiresInHours: this.config.emailVerificationTtlHours,
    });
    return this.dispatchSafely(rendered);
  }

  async sendPasswordReset(to: string, rawToken: string): Promise<EmailDeliveryResult> {
    const rendered = renderPasswordResetTemplate({
      from: this.config.from,
      to,
      storefrontUrl: this.config.storefrontUrl,
      token: rawToken,
      expiresInMinutes: this.config.passwordResetTtlMinutes,
    });
    return this.dispatchSafely(rendered);
  }

  async sendPasswordChangedNotification(to: string, changedAt: Date): Promise<EmailDeliveryResult> {
    const rendered = renderPasswordChangedTemplate({
      from: this.config.from,
      to,
      changedAtUtc: changedAt.toISOString(),
    });
    return this.dispatchSafely(rendered);
  }

  private async dispatchSafely(rendered: RenderedEmail): Promise<EmailDeliveryResult> {
    try {
      const result = await this.provider.send(rendered);
      // Never log email bodies, URLs, or verification/reset tokens.
      this.logger?.info(
        {
          event: "email_dispatched",
          kind: rendered.kind,
          provider: result.provider,
          messageId: result.messageId,
        },
        "Transactional email dispatched",
      );
      return result;
    } catch (error) {
      this.logger?.error(
        {
          event: "email_delivery_failed",
          kind: rendered.kind,
          provider: this.provider.name,
          errorMessage: error instanceof Error ? error.message : "Unknown delivery error",
        },
        "Transactional email delivery failed",
      );
      return {
        delivered: false,
        provider: this.provider.name,
      };
    }
  }
}

export function createEmailProviderFromEnv(env: EnvConfig): EmailProvider {
  if (env.EMAIL_PROVIDER === "resend") {
    if (!env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is required when EMAIL_PROVIDER=resend");
    }
    return new ResendEmailProvider(env.RESEND_API_KEY);
  }
  if (env.EMAIL_PROVIDER === "test") {
    return new InMemoryTestEmailProvider();
  }
  return new LocalEmailProvider();
}

export function createEmailService(
  env: EnvConfig,
  logger?: Logger,
  providerOverride?: EmailProvider,
): EmailService {
  const provider = providerOverride ?? createEmailProviderFromEnv(env);
  return new EmailService(
    provider,
    {
      from: env.EMAIL_FROM,
      storefrontUrl: env.STOREFRONT_URL,
      emailVerificationTtlHours: env.EMAIL_VERIFICATION_TTL_HOURS,
      passwordResetTtlMinutes: env.PASSWORD_RESET_TTL_MINUTES,
    },
    logger,
  );
}
