import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  ApiClientError,
  assertSafeEndpointPath,
  buildPaginationMeta,
  createApiClient,
  createSortQuerySchema,
  emailSchema,
  formatMinorUnits,
  hasForbiddenObjectKeys,
  httpUrlSchema,
  idParamSchema,
  paginationQuerySchema,
  slugSchema,
  strictBooleanQuerySchema,
  validateApiBaseUrl,
} from "../src/index.js";

describe("@stychco/shared Zod schemas & utilities", () => {
  it("validates identifiers, slugs, emails, and safe HTTP URLs", () => {
    expect(idParamSchema.parse({ id: "550e8400-e29b-41d4-a716-446655440000" }).id).toBe(
      "550e8400-e29b-41d4-a716-446655440000",
    );
    expect(() => idParamSchema.parse({ id: "not-a-uuid" })).toThrow();
    expect(() =>
      idParamSchema.parse({ id: "550e8400-e29b-41d4-a716-446655440000", extra: true }),
    ).toThrow();

    expect(slugSchema.parse("linen-overshirt")).toBe("linen-overshirt");
    expect(() => slugSchema.parse("Invalid Slug!")).toThrow();

    expect(emailSchema.parse("customer@stychandco.lk")).toBe("customer@stychandco.lk");
    expect(() => emailSchema.parse("not-an-email")).toThrow();

    expect(httpUrlSchema.parse("https://stychandco.lk")).toBe("https://stychandco.lk");
    expect(() => httpUrlSchema.parse("javascript:alert(1)")).toThrow();
  });

  it("enforces pagination defaults, bounds, strict numeric/boolean parsing, and sorting allowlists", () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(paginationQuerySchema.parse({ page: "2", limit: "50" })).toEqual({ page: 2, limit: 50 });
    expect(() => paginationQuerySchema.parse({ page: "0" })).toThrow();
    expect(() => paginationQuerySchema.parse({ limit: "101" })).toThrow();
    expect(() => paginationQuerySchema.parse({ page: "1.5" })).toThrow();
    expect(() => paginationQuerySchema.parse({ page: "1", unexpected: "x" })).toThrow();

    expect(strictBooleanQuerySchema.parse("true")).toBe(true);
    expect(strictBooleanQuerySchema.parse("false")).toBe(false);
    expect(() => strictBooleanQuerySchema.parse("1")).toThrow();
    expect(() => strictBooleanQuerySchema.parse("yes")).toThrow();

    const sortSchema = createSortQuerySchema(["createdAt", "name"] as const, "createdAt");
    expect(sortSchema.parse({})).toEqual({ sortBy: "createdAt", sortOrder: "desc" });
    expect(sortSchema.parse({ sortBy: "name", sortOrder: "asc" })).toEqual({
      sortBy: "name",
      sortOrder: "asc",
    });
    expect(() => sortSchema.parse({ sortBy: "passwordHash" })).toThrow();
  });

  it("computes pagination metadata, detects prototype pollution keys, and formats minor-unit money", () => {
    expect(buildPaginationMeta(1, 20, 45)).toEqual({
      page: 1,
      limit: 20,
      total: 45,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    expect(hasForbiddenObjectKeys(JSON.parse('{"__proto__":{"admin":true}}'))).toBe(true);
    expect(hasForbiddenObjectKeys({ nested: { constructor: "x" } })).toBe(true);
    expect(hasForbiddenObjectKeys({ safe: { key: "value" } })).toBe(false);

    expect(formatMinorUnits(125000, "LKR", "en-US")).toContain("1,250.00");
    expect(() => formatMinorUnits(12.5)).toThrow(RangeError);
  });
});

describe("@stychco/shared typed API client", () => {
  it("rejects unsafe base URLs and absolute or protocol-relative endpoint paths", () => {
    expect(() => validateApiBaseUrl("ftp://example.com")).toThrow();
    expect(() => validateApiBaseUrl("https://user:pass@example.com")).toThrow();
    expect(() => assertSafeEndpointPath("https://evil.example/steal")).toThrow(ApiClientError);
    expect(() => assertSafeEndpointPath("//evil.example/steal")).toThrow(ApiClientError);
    expect(() => assertSafeEndpointPath("relative/no-slash")).toThrow(ApiClientError);
  });

  it("handles typed JSON success, 204 No Content, structured API errors, invalid JSON, timeout, and abort", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    const client = createApiClient({
      baseUrl: "http://localhost:5000/api/v1",
      timeoutMs: 500,
      fetchImpl: fetchMock,
    });

    // 1. Success with runtime Zod validation & query params
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, data: { service: "stychco-api", status: "running" } }),
        { status: 200, headers: { "content-type": "application/json", "x-request-id": "req-123" } },
      ),
    );
    const data = await client.get("/status", {
      query: { check: true },
      schema: z.object({ service: z.string(), status: z.literal("running") }),
    });
    expect(data).toEqual({ service: "stychco-api", status: "running" });

    // 2. HTTP 204 No Content
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    expect(await client.delete("/items/1")).toBeUndefined();

    // 3. Structured API error with details & requestId
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid input",
            details: [{ field: "email", message: "Invalid email" }],
          },
          requestId: "req-err-1",
        }),
        { status: 400, headers: { "content-type": "application/json" } },
      ),
    );
    await expect(client.post("/validate", { email: "bad" })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      requestId: "req-err-1",
      details: [{ field: "email", message: "Invalid email" }],
    });

    // 4. Invalid JSON response
    fetchMock.mockResolvedValueOnce(
      new Response("{invalid", { status: 200, headers: { "content-type": "application/json" } }),
    );
    await expect(client.get("/broken")).rejects.toThrow(/invalid JSON/i);

    // 5. Unexpected content-type
    fetchMock.mockResolvedValueOnce(
      new Response("<html>error</html>", { status: 200, headers: { "content-type": "text/html" } }),
    );
    await expect(client.get("/html")).rejects.toThrow(/content type/i);

    // 6. AbortController cancellation
    const controller = new AbortController();
    controller.abort();
    await expect(client.get("/status", { signal: controller.signal })).rejects.toMatchObject({
      isAborted: true,
    });

    // 7. Timeout handling
    fetchMock.mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        }),
    );
    await expect(client.get("/slow", { timeoutMs: 20 })).rejects.toMatchObject({
      isTimeout: true,
    });
  });
});
