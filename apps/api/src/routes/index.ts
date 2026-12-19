import { API_VERSION, type ApiRootData, type ServiceStatusData } from "@stychco/shared";
import { Router, type Request, type Response } from "express";
import { sendSuccess } from "../utils/apiResponse.js";

export function createApiV1Router(): Router {
  const router = Router();

  router.get("/", (_req: Request, res: Response) => {
    const data: ApiRootData = {
      service: "stychco-api",
      version: API_VERSION,
      status: "running",
    };
    sendSuccess(res, data);
  });

  router.get("/status", (_req: Request, res: Response) => {
    const data: ServiceStatusData = {
      service: "stychco-api",
      status: "running",
    };
    sendSuccess(res, data);
  });

  return router;
}
