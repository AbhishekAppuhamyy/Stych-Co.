import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { Logger } from "pino";

const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

export function createRequestContextMiddleware(logger: Logger) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const incoming = req.header("x-request-id");
    const requestId =
      incoming && SAFE_REQUEST_ID_PATTERN.test(incoming) ? incoming : crypto.randomUUID();

    res.locals.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);

    const startHr = process.hrtime.bigint();

    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startHr) / 1_000_000;
      logger.info(
        {
          event: "http_request",
          requestId,
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Number(durationMs.toFixed(2)),
        },
        "HTTP request completed",
      );
    });

    next();
  };
}
