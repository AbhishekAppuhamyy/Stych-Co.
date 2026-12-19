import type { z } from "zod";
import { ERROR_CODES } from "../constants/error-codes.js";
import type { ApiResponse } from "../contracts/api.contract.js";
import type { ValidationFieldError } from "../contracts/error.contract.js";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: ValidationFieldError[] | undefined;
  public readonly requestId?: string | undefined;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;
  public readonly isAborted: boolean;

  constructor(params: {
    message: string;
    status: number;
    code: string;
    details?: ValidationFieldError[] | undefined;
    requestId?: string | undefined;
    isNetworkError?: boolean;
    isTimeout?: boolean;
    isAborted?: boolean;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
    this.isNetworkError = params.isNetworkError ?? false;
    this.isTimeout = params.isTimeout ?? false;
    this.isAborted = params.isAborted ?? false;
  }
}

export interface ApiClientConfig {
  baseUrl: string;
  timeoutMs?: number;
  credentials?: RequestCredentials;
  fetchImpl?: typeof fetch;
}

export interface RequestOptions<TData = unknown> {
  method?: HttpMethod;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
  schema?: z.ZodType<TData>;
}

export function validateApiBaseUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid API base URL configuration.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("API base URL must use http or https protocol.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("API base URL must not contain embedded credentials.");
  }

  return parsed.toString().replace(/\/+$/, "");
}

export function assertSafeEndpointPath(endpoint: string): string {
  const trimmed = endpoint.trim();
  if (!trimmed.startsWith("/")) {
    throw new ApiClientError({
      message: "Endpoint path must be a relative path starting with '/'.",
      status: 0,
      code: ERROR_CODES.BAD_REQUEST,
    });
  }

  if (
    trimmed.startsWith("//") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ||
    trimmed.includes("\\")
  ) {
    throw new ApiClientError({
      message: "Absolute, protocol-relative, or malformed endpoint paths are not allowed.",
      status: 0,
      code: ERROR_CODES.BAD_REQUEST,
    });
  }

  return trimmed;
}

export function createApiClient(config: ApiClientConfig) {
  const normalizedBaseUrl = validateApiBaseUrl(config.baseUrl);
  const trustedOrigin = new URL(normalizedBaseUrl).origin;
  const defaultTimeoutMs = config.timeoutMs ?? 15_000;
  const fetchFn = config.fetchImpl ?? globalThis.fetch;

  async function request<TData = unknown>(
    endpoint: string,
    options: RequestOptions<TData> = {},
  ): Promise<TData> {
    const safePath = assertSafeEndpointPath(endpoint);
    const targetUrl = new URL(`${normalizedBaseUrl}${safePath}`);

    if (targetUrl.origin !== trustedOrigin) {
      throw new ApiClientError({
        message: "Destination URL escaped the trusted API origin.",
        status: 0,
        code: ERROR_CODES.BAD_REQUEST,
      });
    }

    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined && value !== null) {
          targetUrl.searchParams.set(key, String(value));
        }
      }
    }

    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) {
        throw new ApiClientError({
          message: "Request was cancelled.",
          status: 0,
          code: "REQUEST_ABORTED",
          isAborted: true,
        });
      }
      options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }

    const timeoutMs = options.timeoutMs ?? defaultTimeoutMs;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const headers = new Headers(options.headers);
    headers.set("Accept", "application/json");

    let serializedBody: BodyInit | undefined;
    if (options.body !== undefined) {
      if (typeof FormData !== "undefined" && options.body instanceof FormData) {
        serializedBody = options.body;
      } else {
        headers.set("Content-Type", "application/json");
        serializedBody = JSON.stringify(options.body);
      }
    }

    try {
      const response = await fetchFn(targetUrl.toString(), {
        method: options.method ?? "GET",
        headers,
        body: serializedBody ?? null,
        credentials: config.credentials ?? "same-origin",
        signal: controller.signal,
      });

      const requestId = response.headers.get("x-request-id") ?? undefined;

      if (response.status === 204) {
        return undefined as TData;
      }

      const contentType = response.headers.get("content-type") ?? "";
      const text = await response.text();

      if (!text.trim()) {
        if (response.ok) {
          return undefined as TData;
        }
        throw new ApiClientError({
          message: "Request failed with an empty response.",
          status: response.status,
          code: ERROR_CODES.INTERNAL_SERVER_ERROR,
          requestId,
        });
      }

      if (!contentType.toLowerCase().includes("application/json")) {
        throw new ApiClientError({
          message: "Unexpected response content type from API.",
          status: response.status,
          code: ERROR_CODES.INTERNAL_SERVER_ERROR,
          requestId,
        });
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        throw new ApiClientError({
          message: "Received invalid JSON response from API.",
          status: response.status,
          code: ERROR_CODES.INTERNAL_SERVER_ERROR,
          requestId,
        });
      }

      if (typeof parsed !== "object" || parsed === null || !("success" in parsed)) {
        throw new ApiClientError({
          message: "Unexpected API response contract.",
          status: response.status,
          code: ERROR_CODES.INTERNAL_SERVER_ERROR,
          requestId,
        });
      }

      const envelope = parsed as ApiResponse<TData>;
      if (!response.ok || envelope.success === false) {
        const errDetail = envelope.success === false ? envelope.error : undefined;
        throw new ApiClientError({
          message: errDetail?.message ?? "API request failed.",
          status: response.status,
          code: errDetail?.code ?? ERROR_CODES.INTERNAL_SERVER_ERROR,
          details: errDetail?.details,
          requestId: (envelope.success === false ? envelope.requestId : undefined) ?? requestId,
        });
      }

      if (options.schema) {
        const validated = options.schema.safeParse(envelope.data);
        if (!validated.success) {
          throw new ApiClientError({
            message: "API response data failed runtime contract validation.",
            status: response.status,
            code: ERROR_CODES.INTERNAL_SERVER_ERROR,
            requestId: envelope.requestId ?? requestId,
          });
        }
        return validated.data;
      }

      return envelope.data;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }

      if (timedOut) {
        throw new ApiClientError({
          message: "Request timed out.",
          status: 0,
          code: "REQUEST_TIMEOUT",
          isTimeout: true,
        });
      }

      if (controller.signal.aborted) {
        throw new ApiClientError({
          message: "Request was cancelled.",
          status: 0,
          code: "REQUEST_ABORTED",
          isAborted: true,
        });
      }

      throw new ApiClientError({
        message: "Network request failed.",
        status: 0,
        code: "NETWORK_ERROR",
        isNetworkError: true,
      });
    } finally {
      clearTimeout(timer);
      if (options.signal) {
        options.signal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  return {
    baseUrl: normalizedBaseUrl,
    request,
    get: <TData = unknown>(
      endpoint: string,
      options?: Omit<RequestOptions<TData>, "method" | "body">,
    ) => request<TData>(endpoint, { ...options, method: "GET" }),
    post: <TData = unknown>(
      endpoint: string,
      body?: unknown,
      options?: Omit<RequestOptions<TData>, "method" | "body">,
    ) => request<TData>(endpoint, { ...options, method: "POST", body }),
    put: <TData = unknown>(
      endpoint: string,
      body?: unknown,
      options?: Omit<RequestOptions<TData>, "method" | "body">,
    ) => request<TData>(endpoint, { ...options, method: "PUT", body }),
    patch: <TData = unknown>(
      endpoint: string,
      body?: unknown,
      options?: Omit<RequestOptions<TData>, "method" | "body">,
    ) => request<TData>(endpoint, { ...options, method: "PATCH", body }),
    delete: <TData = unknown>(
      endpoint: string,
      options?: Omit<RequestOptions<TData>, "method" | "body">,
    ) => request<TData>(endpoint, { ...options, method: "DELETE" }),
  };
}
