export type EmailTemplateKind = "email_verification" | "password_reset" | "password_changed";

export interface RenderedEmail {
  kind: EmailTemplateKind;
  to: string;
  from: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  provider: "local" | "test" | "resend";
  messageId?: string;
  previewPath?: string;
}

export interface EmailProvider {
  readonly name: "local" | "test" | "resend";
  send(message: RenderedEmail): Promise<EmailDeliveryResult>;
}
