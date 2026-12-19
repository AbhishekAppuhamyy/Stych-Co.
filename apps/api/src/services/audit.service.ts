import type { AuthAuditEventType, Prisma } from "../generated/prisma/client.js";
import type { AuditRepository } from "../repositories/audit.repository.js";

const SENSITIVE_KEY_PATTERN =
  /pass(word|phrase)?|token|secret|cookie|authorization|recovery|mfa|hash|apikey|api_key|privatekey|private_key|connectionstring|connection_string|credential/i;

const MAX_METADATA_STRING_LENGTH = 256;
const MAX_METADATA_DEPTH = 4;

/**
 * Masks an IP address to a privacy-minimized network prefix for audit correlation
 * without retaining full personal IP addresses unnecessarily.
 */
export function maskIpPrefix(ip: string | undefined | null): string | null {
  if (!ip) {
    return null;
  }

  const trimmed = ip.trim().replace(/^::ffff:/i, "");
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(trimmed)) {
    const octets = trimmed.split(".");
    return `${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
  }

  if (trimmed.includes(":")) {
    const groups = trimmed.split(":").slice(0, 3).filter(Boolean);
    if (groups.length > 0) {
      return `${groups.join(":")}::/48`;
    }
  }

  return null;
}

/**
 * Recursively strips secret-like keys and bounds string lengths so authentication
 * audit metadata can never persist passwords, tokens, cookies, or TOTP secrets.
 */
export function sanitizeAuditMetadata(
  input: unknown,
  depth = 0,
): Prisma.InputJsonValue | undefined {
  if (input === null || input === undefined) {
    return undefined;
  }

  if (depth >= MAX_METADATA_DEPTH) {
    return "[TRUNCATED]";
  }

  if (typeof input === "string") {
    return input.length > MAX_METADATA_STRING_LENGTH
      ? `${input.slice(0, MAX_METADATA_STRING_LENGTH)}...[TRUNCATED]`
      : input;
  }

  if (typeof input === "number" || typeof input === "boolean") {
    return input;
  }

  if (Array.isArray(input)) {
    return input.slice(0, 20).map((item) => sanitizeAuditMetadata(item, depth + 1) ?? null);
  }

  if (typeof input === "object") {
    const out: Record<string, Prisma.InputJsonValue> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
        continue;
      }
      const sanitized = sanitizeAuditMetadata(value, depth + 1);
      if (sanitized !== undefined) {
        out[key] = sanitized;
      }
    }
    return out;
  }

  return undefined;
}

export interface RecordAuthAuditEventInput {
  eventType: AuthAuditEventType;
  actorUserId?: string | null;
  targetUserId?: string | null;
  requestId?: string | null;
  clientIp?: string | null;
  metadata?: Record<string, unknown>;
}

export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

  async recordEvent(input: RecordAuthAuditEventInput) {
    const ipPrefix = maskIpPrefix(input.clientIp);
    const mergedMetadata = {
      ...(input.metadata ?? {}),
      ...(ipPrefix ? { ipPrefix } : {}),
    };
    const sanitizedMetadata =
      Object.keys(mergedMetadata).length > 0 ? sanitizeAuditMetadata(mergedMetadata) : undefined;
    return this.auditRepository.create({
      eventType: input.eventType,
      actorUserId: input.actorUserId ?? null,
      targetUserId: input.targetUserId ?? null,
      requestId: input.requestId ?? null,
      ...(sanitizedMetadata !== undefined ? { metadata: sanitizedMetadata } : {}),
    });
  }
}
