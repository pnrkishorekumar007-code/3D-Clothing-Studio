/** Fixed seven-day absolute session lifetime. Not configurable (P3/P8). */
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;

export const SESSION_TOKEN_BYTES = 32;
export const SESSION_COOKIE_NAME = "clothing_session";
export const CSRF_COOKIE_NAME = "clothing_csrf";
export const CSRF_HEADER_NAME = "x-csrf-token";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_CHARACTERS = 128;
/** bcrypt hashes at most 72 UTF-8 bytes; reject longer inputs instead of silently truncating. */
export const PASSWORD_MAX_UTF8_BYTES = 72;
export const DISPLAY_NAME_MAX_LENGTH = 80;
export const EMAIL_MAX_LENGTH = 320;

/** Initial P8 upload limits; configurable per environment. */
export const DEFAULT_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const DEFAULT_UPLOAD_MAX_DIMENSION_PX = 4096;
export const DEFAULT_PRESIGNED_PUT_TTL_SECONDS = 5 * 60;
export const DEFAULT_SIGNED_GET_TTL_SECONDS = 10 * 60;

export const ALLOWED_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

/** Initial P7 rate-limit thresholds; all overridable per environment. */
export const RATE_LIMIT_WINDOW_SECONDS = 60;
export const RATE_LIMIT_DEFAULTS = {
  register: 5,
  login: 10,
  passwordChange: 5,
  presign: 30,
  assetRegister: 20,
  exportRegister: 20,
} as const;

export type RateLimitScope = keyof typeof RATE_LIMIT_DEFAULTS;
