import { ERROR_CODES, type HealthLiveData, type HealthReadyData } from "@stychco/shared";
import { Router, type Request, type Response } from "express";
import { sendError, sendSuccess } from "../utils/apiResponse.js";

export type ReadinessChecker = () => Promise<boolean>;

export function createHealthRouter(checkReadiness?: ReadinessChecker): Router {
  const router = Router();

  router.get("/live", (_req: Request, res: Response) => {
    const data: HealthLiveData = {
      service: "stychco-api",
      status: "live",
    };
    sendSuccess(res, data);
  });

  router.get("/ready", async (_req: Request, res: Response) => {
    if (!checkReadiness) {
      sendError(
        res,
        503,
        ERROR_CODES.SERVICE_UNAVAILABLE,
        "Database readiness probe is not configured",
      );
      return;
    }

    const isReady = await checkReadiness();
    if (!isReady) {
      sendError(
        res,
        503,
        ERROR_CODES.SERVICE_UNAVAILABLE,
        "Required database dependency is unavailable",
      );
      return;
    }

    const data: HealthReadyData = {
      service: "stychco-api",
      status: "ready",
      database: "connected",
    };
    sendSuccess(res, data);
  });

  return router;
}
