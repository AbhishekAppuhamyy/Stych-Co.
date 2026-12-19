import { ApiClientError } from "@stychco/shared";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export function applyAdminApiFormErrors<TValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TValues>,
  allowedFields: readonly Path<TValues>[],
): string {
  if (error instanceof ApiClientError) {
    const allowedSet = new Set<string>(allowedFields);
    if (error.details && error.details.length > 0) {
      for (const detail of error.details) {
        if (allowedSet.has(detail.field)) {
          setError(detail.field as Path<TValues>, {
            type: "server",
            message: detail.message,
          });
        }
      }
    }
    return error.message;
  }

  return "An unexpected error occurred. Please try again.";
}
