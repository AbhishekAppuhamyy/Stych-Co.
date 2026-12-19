import { z } from "zod";
import { VALIDATION_LIMITS } from "../constants/validation.js";

export const uuidSchema = z.uuid("Must be a valid UUID");

export const slugSchema = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(
    VALIDATION_LIMITS.SHORT_TEXT_MAX,
    `Slug must be at most ${VALIDATION_LIMITS.SHORT_TEXT_MAX} characters`,
  )
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain lowercase letters, numbers, and hyphens only",
  );

export const requestIdSchema = z
  .string()
  .min(VALIDATION_LIMITS.REQUEST_ID_MIN)
  .max(VALIDATION_LIMITS.REQUEST_ID_MAX)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid request identifier format");

export const idParamSchema = z
  .object({
    id: uuidSchema,
  })
  .strict();

export type IdParam = z.infer<typeof idParamSchema>;
