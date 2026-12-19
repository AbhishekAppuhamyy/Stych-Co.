import { z } from "zod";
import { PAGINATION_DEFAULTS } from "../constants/pagination.js";
import { positiveIntQuerySchema } from "./common.schema.js";

export const paginationQuerySchema = z
  .object({
    page: positiveIntQuerySchema.optional().default(PAGINATION_DEFAULTS.PAGE),
    limit: positiveIntQuerySchema
      .refine((n) => n <= PAGINATION_DEFAULTS.MAX_LIMIT, {
        message: `Limit must be at most ${PAGINATION_DEFAULTS.MAX_LIMIT}`,
      })
      .optional()
      .default(PAGINATION_DEFAULTS.LIMIT),
  })
  .strict();

export type ParsedPaginationQuery = z.infer<typeof paginationQuerySchema>;
