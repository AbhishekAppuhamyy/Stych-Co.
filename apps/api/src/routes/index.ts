import {
  API_VERSION,
  type ApiRootData,
  type ApiSuccessResponse,
  type ServiceStatusData,
} from "@stychco/shared";
import { Router, type Request, type Response } from "express";

export function createApiV1Router(): Router {
  const router = Router();

  router.get("/", (_req: Request, res: Response<ApiSuccessResponse<ApiRootData>>) => {
    res.status(200).json({
      success: true,
      data: {
        service: "stychco-api",
        version: API_VERSION,
        status: "running",
      },
    });
  });

  router.get("/status", (_req: Request, res: Response<ApiSuccessResponse<ServiceStatusData>>) => {
    res.status(200).json({
      success: true,
      data: {
        service: "stychco-api",
        status: "running",
      },
    });
  });

  return router;
}
