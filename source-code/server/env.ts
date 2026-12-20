import { z } from "zod";
import {
  DEFAULT_PRESIGNED_PUT_TTL_SECONDS,
  DEFAULT_SIGNED_GET_TTL_SECONDS,
  DEFAULT_UPLOAD_MAX_BYTES,
  DEFAULT_UPLOAD_MAX_DIMENSION_PX,
  RATE_LIMIT_DEFAULTS,
  RATE_LIMIT_WINDOW_SECONDS,
  type RateLimitScope,
} from "@/shared/constants/limits";

export class EnvValidationError extends Error {
  readonly keys: string[];

  constructor(keys: string[]) {
    super(`Invalid or missing environment configuration: ${keys.join(", ")}`);
    this.name = "EnvValidationError";
    this.keys = keys;
  }
}

function intFromEnv(defaultValue: number, min: number, max: number, label: string) {
  return z.preprocess(
    (value) => (value === undefined || value === "" ? String(defaultValue) : value),
    z
      .string()
      .regex(/^\d+$/u, `${label} must be a whole number.`)
      .transform(Number)
      .pipe(
        z
          .number()
          .int()
          .min(min, `${label} must be between ${min} and ${max}.`)
          .max(max, `${label} must be between ${min} and ${max}.`),
      ),
  );
}

function isPostgresUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "postgres:" || url.protocol === "postgresql:";
  } catch {
    return false;
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isHttpOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && url.origin === value;
  } catch {
    return false;
  }
}

const bucketNameSchema = z
  .string()
  .trim()
  .regex(
    /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/u,
    "Bucket names must be lowercase letters, digits and hyphens.",
  );

const uploadLimitFields = {
  UPLOAD_MAX_BYTES: intFromEnv(
    DEFAULT_UPLOAD_MAX_BYTES,
    1024,
    100 * 1024 * 1024,
    "UPLOAD_MAX_BYTES",
  ),
  UPLOAD_MAX_DIMENSION_PX: intFromEnv(
    DEFAULT_UPLOAD_MAX_DIMENSION_PX,
    64,
    16384,
    "UPLOAD_MAX_DIMENSION_PX",
  ),
};

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL is required.")
    .refine(isPostgresUrl, "DATABASE_URL must be a PostgreSQL connection URL."),
  DIRECT_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z
      .string()
      .trim()
      .refine(isPostgresUrl, "DIRECT_URL must be a PostgreSQL connection URL.")
      .optional(),
  ),
  DATABASE_ADAPTER: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.enum(["neon", "pg"]).optional(),
  ),
  APP_ORIGIN: z
    .string()
    .trim()
    .min(1, "APP_ORIGIN is required.")
    .refine(isHttpOrigin, "APP_ORIGIN must be an http(s) origin without a path or trailing slash."),
  PASSWORD_BCRYPT_COST: intFromEnv(12, 10, 15, "PASSWORD_BCRYPT_COST"),
  ...uploadLimitFields,
  PRESIGNED_PUT_TTL_SECONDS: intFromEnv(
    DEFAULT_PRESIGNED_PUT_TTL_SECONDS,
    60,
    3600,
    "PRESIGNED_PUT_TTL_SECONDS",
  ),
  SIGNED_GET_TTL_SECONDS: intFromEnv(
    DEFAULT_SIGNED_GET_TTL_SECONDS,
    60,
    3600,
    "SIGNED_GET_TTL_SECONDS",
  ),
  RATE_LIMIT_WINDOW_SECONDS: intFromEnv(
    RATE_LIMIT_WINDOW_SECONDS,
    10,
    3600,
    "RATE_LIMIT_WINDOW_SECONDS",
  ),
  RATE_LIMIT_REGISTER_MAX: intFromEnv(
    RATE_LIMIT_DEFAULTS.register,
    1,
    100000,
    "RATE_LIMIT_REGISTER_MAX",
  ),
  RATE_LIMIT_LOGIN_MAX: intFromEnv(RATE_LIMIT_DEFAULTS.login, 1, 100000, "RATE_LIMIT_LOGIN_MAX"),
  RATE_LIMIT_PASSWORD_CHANGE_MAX: intFromEnv(
    RATE_LIMIT_DEFAULTS.passwordChange,
    1,
    100000,
    "RATE_LIMIT_PASSWORD_CHANGE_MAX",
  ),
  RATE_LIMIT_PRESIGN_MAX: intFromEnv(
    RATE_LIMIT_DEFAULTS.presign,
    1,
    100000,
    "RATE_LIMIT_PRESIGN_MAX",
  ),
  RATE_LIMIT_ASSET_REGISTER_MAX: intFromEnv(
    RATE_LIMIT_DEFAULTS.assetRegister,
    1,
    100000,
    "RATE_LIMIT_ASSET_REGISTER_MAX",
  ),
  RATE_LIMIT_EXPORT_REGISTER_MAX: intFromEnv(
    RATE_LIMIT_DEFAULTS.exportRegister,
    1,
    100000,
    "RATE_LIMIT_EXPORT_REGISTER_MAX",
  ),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export const uploadLimitsSchema = z.object(uploadLimitFields);
export type UploadLimits = z.infer<typeof uploadLimitsSchema>;

/** P8 upload caps only: lets catalogue scripts validate assets without runtime auth secrets. */
export function getUploadLimits(
  source: Record<string, string | undefined> = process.env,
): UploadLimits {
  const parsed = uploadLimitsSchema.safeParse(source);
  if (!parsed.success) {
    throw new EnvValidationError(failingKeys(parsed.error));
  }
  return parsed.data;
}

export const RATE_LIMIT_ENV_KEYS = {
  register: "RATE_LIMIT_REGISTER_MAX",
  login: "RATE_LIMIT_LOGIN_MAX",
  passwordChange: "RATE_LIMIT_PASSWORD_CHANGE_MAX",
  presign: "RATE_LIMIT_PRESIGN_MAX",
  assetRegister: "RATE_LIMIT_ASSET_REGISTER_MAX",
  exportRegister: "RATE_LIMIT_EXPORT_REGISTER_MAX",
} as const satisfies Record<RateLimitScope, keyof ServerEnv>;

function failingKeys(error: z.ZodError): string[] {
  return Array.from(new Set(error.issues.map((issue) => String(issue.path[0] ?? "environment"))));
}

/** Parsed on demand: never during module import, so builds without runtime secrets still succeed. */
export function getServerEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  const parsed = serverEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new EnvValidationError(failingKeys(parsed.error));
  }
  return parsed.data;
}

export const storageEnvSchema = z.object({
  R2_ENDPOINT: z
    .string()
    .trim()
    .min(1, "R2_ENDPOINT is required.")
    .refine(isHttpUrl, "R2_ENDPOINT must be an http(s) URL."),
  R2_ACCESS_KEY_ID: z.string().trim().min(1, "R2_ACCESS_KEY_ID is required."),
  R2_SECRET_ACCESS_KEY: z.string().min(1, "R2_SECRET_ACCESS_KEY is required."),
  R2_PUBLIC_BUCKET: bucketNameSchema,
  R2_PRIVATE_BUCKET: bucketNameSchema,
  R2_PUBLIC_BASE_URL: z
    .string()
    .trim()
    .min(1, "R2_PUBLIC_BASE_URL is required.")
    .refine(isHttpUrl, "R2_PUBLIC_BASE_URL must be an http(s) URL."),
  R2_REGION: z.string().trim().min(1).default("auto"),
});

export type StorageEnv = z.infer<typeof storageEnvSchema>;

export function getStorageEnv(
  source: Record<string, string | undefined> = process.env,
): StorageEnv {
  const parsed = storageEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new EnvValidationError(failingKeys(parsed.error));
  }
  if (parsed.data.R2_PUBLIC_BUCKET === parsed.data.R2_PRIVATE_BUCKET) {
    throw new EnvValidationError(["R2_PUBLIC_BUCKET", "R2_PRIVATE_BUCKET"]);
  }
  return parsed.data;
}
