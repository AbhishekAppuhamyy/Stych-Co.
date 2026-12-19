export const API_VERSION = "v1" as const;
export const API_VERSION_PREFIX = "/api/v1" as const;

export interface ServiceStatusData {
  service: string;
  status: "running";
}

export interface ApiRootData {
  service: string;
  version: typeof API_VERSION;
  status: "running";
}

export interface HealthLiveData {
  service: string;
  status: "live";
}

export interface HealthReadyData {
  service: string;
  status: "ready";
  database: "connected";
}
