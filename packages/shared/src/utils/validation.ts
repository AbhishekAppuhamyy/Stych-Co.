import type { z } from "zod";
import { FORBIDDEN_OBJECT_KEYS } from "../constants/validation.js";
import type { ValidationFieldError } from "../contracts/error.contract.js";

export function formatZodErrors(error: z.ZodError): ValidationFieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.length > 0 ? issue.path.join(".") : "_root",
    message: issue.message,
    code: issue.code,
  }));
}

export function hasForbiddenObjectKeys(value: unknown): boolean {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenObjectKeys(item));
  }

  for (const key of Object.keys(value)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key)) {
      return true;
    }
    const child = (value as Record<string, unknown>)[key];
    if (hasForbiddenObjectKeys(child)) {
      return true;
    }
  }

  return false;
}
