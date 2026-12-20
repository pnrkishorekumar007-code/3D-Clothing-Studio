import { createHash, randomUUID } from "node:crypto";
import { getPrisma } from "@/server/db/prisma";
import { getServerEnv, RATE_LIMIT_ENV_KEYS } from "@/server/env";
import { ApiError } from "@/server/http/api";
import { ERROR_CODES } from "@/shared/api/errors";
import type { RateLimitScope } from "@/shared/constants/limits";

export type RateLimitDecision = {
  allowed: boolean;
  count: number;
  limit: number;
  retryAfterSeconds: number;
  subjectHash: string;
};

function hashSubject(scope: RateLimitScope, subject: string): string {
  return createHash("sha256").update(`rate-limit:v1:${scope}:${subject}`, "utf8").digest("hex");
}

/**
 * Fixed-window counter in the internal Neon technical table, incremented atomically through
 * one INSERT ... ON CONFLICT statement so limits hold across serverless instances. Only a
 * scoped SHA-256 subject hash is stored; thresholds and the window are environment-configurable.
 */
export async function consumeRateLimit(input: {
  scope: RateLimitScope;
  subject: string;
  limit: number;
  windowSeconds: number;
  now?: Date;
}): Promise<RateLimitDecision> {
  const now = input.now ?? new Date();
  const windowMs = input.windowSeconds * 1000;
  const windowStartMs = Math.floor(now.getTime() / windowMs) * windowMs;
  const windowStart = new Date(windowStartMs);
  const expiresAt = new Date(windowStartMs + windowMs);
  const subjectHash = hashSubject(input.scope, input.subject);

  const rows = await getPrisma().$queryRaw<Array<{ count: number }>>`
    INSERT INTO "internal_rate_limit_buckets"
      ("id", "scope", "subject_hash", "window_start", "count", "expires_at", "created_at", "updated_at")
    VALUES
      (${randomUUID()}::uuid, ${input.scope}::text, ${subjectHash}::text, ${windowStart}::timestamptz,
       1, ${expiresAt}::timestamptz, ${now}::timestamptz, ${now}::timestamptz)
    ON CONFLICT ("scope", "subject_hash", "window_start")
    DO UPDATE SET
      "count" = "internal_rate_limit_buckets"."count" + 1,
      "updated_at" = EXCLUDED."updated_at"
    RETURNING "count"
  `;

  const count = Number(rows[0]?.count ?? 1);
  const allowed = count <= input.limit;
  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((windowStartMs + windowMs - now.getTime()) / 1000));

  return { allowed, count, limit: input.limit, retryAfterSeconds, subjectHash };
}

/** Applies the configured threshold for a P7 scope and throws the standard 429 envelope. */
export async function enforceRateLimit(
  scope: RateLimitScope,
  subject: string,
  now?: Date,
): Promise<RateLimitDecision> {
  const env = getServerEnv();
  const decision = await consumeRateLimit({
    scope,
    subject,
    limit: env[RATE_LIMIT_ENV_KEYS[scope]],
    windowSeconds: env.RATE_LIMIT_WINDOW_SECONDS,
    now,
  });

  if (!decision.allowed) {
    throw new ApiError(
      429,
      ERROR_CODES.RATE_LIMITED,
      "Too many requests. Please try again later.",
      { retryAfterSeconds: decision.retryAfterSeconds },
      { "Retry-After": String(decision.retryAfterSeconds) },
    );
  }
  return decision;
}
