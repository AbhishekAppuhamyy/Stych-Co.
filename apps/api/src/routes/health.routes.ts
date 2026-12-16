import type { ApiErrorResponse, ApiSuccessResponse } from "@stychco/shared";
import { Router, type Request, type Response } from "express";

export type ReadinessChecker = () => Promise<boolean>;

interface LiveData {
  service: string;
  status: "live";
}

interface ReadyData {
  service: string;
  status: "ready";
  database: "connected";
}

export function createHealthRouter(checkReadiness?: ReadinessChecker): Router {
  const router = Router();

  router.get("/live", (_req: Request, res: Response<ApiSuccessResponse<LiveData>>) => {
    res.status(200).json({
      success: true,
      data: {
        service: "stychco-api",
        status: "live",
      },
    });
  });

  router.get(
    "/ready",
    async (_req: Request, res: Response<ApiSuccessResponse<ReadyData> | ApiErrorResponse>) => {
      if (!checkReadiness) {
        res.status(503).json({
          success: false,
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Database readiness probe is not configured",
          },
        });
        return;
      }

      const isReady = await checkReadiness();
      if (!isReady) {
        res.status(503).json({
          success: false,
          error: {
            code: "SERVICE_UNAVAILABLE",
            message: "Required database dependency is unavailable",
          },
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: {
          service: "stychco-api",
          status: "ready",
          database: "connected",
        },
      });
    },
  );

  return router;
}
