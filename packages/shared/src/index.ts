// Constants
export { ERROR_CODES, type ErrorCode } from "./constants/error-codes.js";
export {
  PAGINATION_DEFAULTS,
  SORT_DIRECTIONS,
  type SortDirection,
} from "./constants/pagination.js";
export { FORBIDDEN_OBJECT_KEYS, VALIDATION_LIMITS } from "./constants/validation.js";

// Contracts
export {
  isApiErrorResponse,
  isApiSuccessResponse,
  type ApiResponse,
  type ApiSuccessResponse,
  type PaginatedApiResponse,
} from "./contracts/api.contract.js";
export {
  ACCOUNT_STATUSES,
  AUTH_ERROR_CODES,
  AUTHENTICATION_LEVELS,
  SESSION_CONTEXTS,
  toPublicSessionDto,
  toPublicSessionListItemDto,
  toPublicUserDto,
  type AccountStatus,
  type AuthCsrfData,
  type AuthErrorCode,
  type AuthenticationLevel,
  type AuthMessageData,
  type AuthSessionData,
  type AuthSessionListData,
  type PublicSessionDto,
  type PublicSessionListItemDto,
  type PublicUserDto,
  type SessionContext,
} from "./contracts/auth.contract.js";
export {
  type ApiErrorDetail,
  type ApiErrorResponse,
  type ValidationFieldError,
} from "./contracts/error.contract.js";
export {
  API_VERSION,
  API_VERSION_PREFIX,
  type ApiRootData,
  type HealthLiveData,
  type HealthReadyData,
  type ServiceStatusData,
} from "./contracts/health.contract.js";
export {
  buildPaginationMeta,
  type PaginatedData,
  type PaginationMeta,
  type PaginationQuery,
  type SortQuery,
} from "./contracts/pagination.contract.js";

// Schemas
export {
  changePasswordRequestSchema,
  loginRequestSchema,
  normalizeEmail,
  opaqueTokenInputSchema,
  PASSWORD_POLICY,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  passwordSchema,
  registerRequestSchema,
  resendVerificationRequestSchema,
  verifyEmailRequestSchema,
  type ChangePasswordRequest,
  type LoginRequest,
  type PasswordResetConfirm,
  type PasswordResetRequest,
  type RegisterRequest,
  type ResendVerificationRequest,
  type VerifyEmailRequest,
} from "./schemas/auth.schema.js";
export {
  boundedTextSchema,
  emailSchema,
  httpUrlSchema,
  isoDateTimeSchema,
  nonEmptyStringSchema,
  positiveIntQuerySchema,
  positiveIntSchema,
  searchQuerySchema,
  strictBooleanQuerySchema,
} from "./schemas/common.schema.js";
export {
  idParamSchema,
  requestIdSchema,
  slugSchema,
  uuidSchema,
  type IdParam,
} from "./schemas/identifiers.schema.js";
export { paginationQuerySchema, type ParsedPaginationQuery } from "./schemas/pagination.schema.js";
export { createSortQuerySchema, sortDirectionSchema } from "./schemas/sorting.schema.js";

// Utilities
export { formatIsoDateUtc, formatMinorUnits } from "./utils/formatting.js";
export {
  ApiClientError,
  assertSafeEndpointPath,
  createApiClient,
  validateApiBaseUrl,
  type ApiClientConfig,
  type HttpMethod,
  type RequestOptions,
} from "./utils/http-client.js";
export { formatZodErrors, hasForbiddenObjectKeys } from "./utils/validation.js";
