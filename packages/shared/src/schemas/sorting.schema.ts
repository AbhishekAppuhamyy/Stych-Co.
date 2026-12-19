import { z } from "zod";
import { SORT_DIRECTIONS } from "../constants/pagination.js";

export const sortDirectionSchema = z.enum(SORT_DIRECTIONS);

export function createSortQuerySchema<const TFields extends readonly [string, ...string[]]>(
  allowedFields: TFields,
  defaultField?: TFields[number],
) {
  return z
    .object({
      sortBy: defaultField
        ? z.enum(allowedFields).optional().default(defaultField)
        : z.enum(allowedFields).optional(),
      sortOrder: sortDirectionSchema.optional().default("desc"),
    })
    .strict();
}
