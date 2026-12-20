export const ERROR_CODES = {
  VALIDATION_ERROR: "validation_error",
  INVALID_JSON: "invalid_json",
  UNAUTHENTICATED: "unauthenticated",
  INVALID_CREDENTIALS: "invalid_credentials",
  INVALID_CURRENT_PASSWORD: "invalid_current_password",
  CSRF_INVALID: "csrf_invalid",
  ORIGIN_NOT_ALLOWED: "origin_not_allowed",
  RATE_LIMITED: "rate_limited",
  NOT_FOUND: "not_found",
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  UNSUPPORTED_MEDIA_TYPE: "unsupported_media_type",
  SERVICE_UNAVAILABLE: "service_unavailable",
  INTERNAL_ERROR: "internal_error",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
