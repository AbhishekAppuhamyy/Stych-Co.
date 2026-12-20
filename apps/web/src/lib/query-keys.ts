export const queryKeys = {
  all: ["stychco", "web"] as const,
  health: {
    all: () => [...queryKeys.all, "health"] as const,
    status: () => [...queryKeys.health.all(), "status"] as const,
  },
  auth: {
    all: () => [...queryKeys.all, "auth"] as const,
    me: () => [...queryKeys.auth.all(), "me"] as const,
    sessions: () => [...queryKeys.auth.all(), "sessions"] as const,
  },
} as const;
