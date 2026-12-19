export const adminQueryKeys = {
  all: ["stychco", "admin"] as const,
  health: {
    all: () => [...adminQueryKeys.all, "health"] as const,
    status: () => [...adminQueryKeys.health.all(), "status"] as const,
  },
} as const;
