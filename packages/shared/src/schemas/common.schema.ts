import { z } from "zod";
import { VALIDATION_LIMITS } from "../constants/validation.js";

export const nonEmptyStringSchema = z
  .string()
  .trim()
  .min(1, "Value is required")
  .max(
    VALIDATION_LIMITS.MEDIUM_TEXT_MAX,
    `Value must be at most ${VALIDATION_LIMITS.MEDIUM_TEXT_MAX} characters`,
  );

export function boundedTextSchema(maxLength: number = VALIDATION_LIMITS.MEDIUM_TEXT_MAX) {
  return z
    .string()
    .trim()
    .min(1, "Value is required")
    .max(maxLength, `Value must be at most ${maxLength} characters`);
}

export const emailSchema = z
  .string()
  .trim()
  .max(
    VALIDATION_LIMITS.EMAIL_MAX,
    `Email must be at most ${VALIDATION_LIMITS.EMAIL_MAX} characters`,
  )
  .email("Must be a valid email address");

export const httpUrlSchema = z
  .string()
  .trim()
  .max(VALIDATION_LIMITS.URL_MAX, `URL must be at most ${VALIDATION_LIMITS.URL_MAX} characters`)
  .refine((val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "Must be a valid http or https URL");

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const positiveIntSchema = z
  .number()
  .int("Must be an integer")
  .positive("Must be a positive integer");

export const strictBooleanQuerySchema = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => {
    if (typeof val === "boolean") return val;
    return val === "true";
  });

export const positiveIntQuerySchema = z.union([z.number(), z.string()]).transform((val, ctx) => {
  if (typeof val === "number") {
    if (!Number.isInteger(val) || val < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a positive integer" });
      return z.NEVER;
    }
    return val;
  }

  const trimmed = val.trim();
  if (!/^[1-9]\d*$/.test(trimmed)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a positive integer" });
    return z.NEVER;
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a safe positive integer" });
    return z.NEVER;
  }

  return parsed;
});

export const searchQuerySchema = z
  .string()
  .trim()
  .min(1)
  .max(VALIDATION_LIMITS.SEARCH_QUERY_MAX)
  .optional();
