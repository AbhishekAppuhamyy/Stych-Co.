export const queryKeys = {
  all: ["stychco", "web"] as const,
  health: {
    all: () => [...queryKeys.all, "health"] as const,
    status: () => [...queryKeys.health.all(), "status"] as const,
  },
} as const;
