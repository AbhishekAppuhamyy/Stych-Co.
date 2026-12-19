export const VALIDATION_LIMITS = {
  SHORT_TEXT_MAX: 100,
  MEDIUM_TEXT_MAX: 255,
  LONG_TEXT_MAX: 2000,
  EMAIL_MAX: 254,
  URL_MAX: 2048,
  SEARCH_QUERY_MAX: 120,
  REQUEST_ID_MIN: 8,
  REQUEST_ID_MAX: 64,
} as const;

export const FORBIDDEN_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);
