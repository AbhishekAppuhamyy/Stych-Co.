import { idParamSchema, nonEmptyStringSchema, paginationQuerySchema } from "@stychco/shared";
import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  mapPrismaError,
} from "../../src/errors/AppError.js";
import { createLogger } from "../../src/lib/logger.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { notFoundHandler } from "../../src/middleware/notFound.js";
import { createRequestContextMiddleware } from "../../src/middleware/requestId.js";
import { validateRequest, type ValidatedRequestData } from "../../src/middleware/validate.js";
import {
  sendCreated,
  sendNoContent,
  sendPaginated,
  sendSuccess,
} from "../../src/utils/apiResponse.js";

function buildTestApp() {
  const app = express();
  const logger = createLogger({ level: "fatal", environment: "test" });

  app.use(createRequestContextMiddleware(logger));
  app.use(express.json({ limit: "16kb", strict: true }));

  const createItemBody = z
    .object({
      title: nonEmptyStringSchema,
    })
    .strict();

  app.post("/items", validateRequest({ body: createItemBody }), (_req, res) => {
    const { body } = res.locals.validated as ValidatedRequestData<{ title: string }>;
    sendCreated(res, { title: body.title });
  });

  app.get("/items", validateRequest({ query: paginationQuerySchema }), (_req, res) => {
    const { query } = res.locals.validated as ValidatedRequestData<
      unknown,
      unknown,
      { page: number; limit: number }
    >;
    sendPaginated(res, [{ id: "1" }], { page: query.page, limit: query.limit, total: 25 });
  });

  app.get("/items/:id", validateRequest({ params: idParamSchema }), (_req, res) => {
    const { params } = res.locals.validated as ValidatedRequestData<unknown, { id: string }>;
    sendSuccess(res, { id: params.id });
  });

  app.delete("/items/:id", validateRequest({ params: idParamSchema }), (_req, res) => {
    sendNoContent(res);
  });

  app.get("/errors/async", async () => {
    throw new ConflictError("Duplicate resource");
  });

  app.get("/errors/prisma-unique", () => {
    throw { code: "P2002", message: "Unique constraint failed on secret_table.secret_col" };
  });

  app.get("/errors/unauthorized", () => {
    throw new UnauthorizedError();
  });

  app.get("/errors/forbidden", () => {
    throw new ForbiddenError();
  });

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("Backend standardized responses, error mapping, and Zod validation middleware", () => {
  const app = buildTestApp();

  it("validates body, params, and query and returns standardized 201, 200 paginated, and 204 responses", async () => {
    const created = await request(app).post("/items").send({ title: "  Editorial Coat  " });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      success: true,
      data: { title: "Editorial Coat" },
    });
    expect(typeof created.body.requestId).toBe("string");

    const list = await request(app).get("/items?page=2&limit=10");
    expect(list.status).toBe(200);
    expect(list.body).toMatchObject({
      success: true,
      data: [{ id: "1" }],
      meta: {
        pagination: {
          page: 2,
          limit: 10,
          total: 25,
          totalPages: 3,
          hasNextPage: true,
          hasPreviousPage: true,
        },
      },
    });

    const del = await request(app).delete("/items/550e8400-e29b-41d4-a716-446655440000");
    expect(del.status).toBe(204);
    expect(del.text).toBe("");
  });

  it("rejects invalid body, unknown mutation properties, invalid UUID params, invalid pagination, and prototype keys", async () => {
    const badBody = await request(app).post("/items").send({ title: "", extraField: "hack" });
    expect(badBody.status).toBe(400);
    expect(badBody.body.error.code).toBe("VALIDATION_ERROR");
    expect(badBody.body.error.details.length).toBeGreaterThan(0);

    const protoBody = await request(app)
      .post("/items")
      .set("Content-Type", "application/json")
      .send('{"title":"ok","__proto__":{"isAdmin":true}}');
    expect(protoBody.status).toBe(400);
    expect(protoBody.body.error.code).toBe("VALIDATION_ERROR");

    const badParam = await request(app).get("/items/not-a-uuid");
    expect(badParam.status).toBe(400);
    expect(badParam.body.error.code).toBe("VALIDATION_ERROR");

    const badQuery = await request(app).get("/items?limit=999");
    expect(badQuery.status).toBe(400);
    expect(badQuery.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("propagates async operational errors and sanitizes Prisma errors without leaking schema details", async () => {
    const asyncErr = await request(app).get("/errors/async");
    expect(asyncErr.status).toBe(409);
    expect(asyncErr.body.error.code).toBe("CONFLICT");

    const prismaErr = await request(app).get("/errors/prisma-unique");
    expect(prismaErr.status).toBe(409);
    expect(prismaErr.body.error.code).toBe("CONFLICT");
    expect(JSON.stringify(prismaErr.body)).not.toContain("secret_table");

    expect(mapPrismaError({ code: "P2025" })).toBeInstanceOf(NotFoundError);
    expect(mapPrismaError({ code: "P2024" })?.statusCode).toBe(503);

    expect((await request(app).get("/errors/unauthorized")).status).toBe(401);
    expect((await request(app).get("/errors/forbidden")).status).toBe(403);
  });
});
