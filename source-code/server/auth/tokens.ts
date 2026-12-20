import { createHash, randomBytes } from "node:crypto";
import { SESSION_TOKEN_BYTES } from "@/shared/constants/limits";

/** Base64url encoding of 32 random bytes (256 bits) is always 43 characters. */
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/u;

export function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
}

export function isValidSessionToken(value: string | null | undefined): value is string {
  return typeof value === "string" && SESSION_TOKEN_PATTERN.test(value);
}

/** Only this SHA-256 hex digest is stored in sessions.token_hash; the raw token never is. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
