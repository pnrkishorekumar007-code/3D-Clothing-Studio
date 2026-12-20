import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const KEY_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/u;
const BASE64_STANDARD_PATTERN = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/u;
const CSRF_TOKEN_MAX_LENGTH = 1024;

export class CsrfConfigError extends Error {
  constructor(message = "CSRF signing keys are not configured correctly.") {
    super(message);
    this.name = "CsrfConfigError";
  }
}

export type CsrfKey = { kid: string; key: Buffer };
export type CsrfKeyRing = { current: CsrfKey; previous?: CsrfKey };

const csrfPayloadSchema = z
  .object({
    v: z.literal(1),
    kid: z.string().regex(KEY_ID_PATTERN),
    nonce: z.string().regex(/^[A-Za-z0-9_-]{22}$/u),
    exp: z.number().int().positive(),
    sb: z.string().regex(/^[A-Za-z0-9_-]{43}$/u),
  })
  .strict();

export type CsrfPayload = z.infer<typeof csrfPayloadSchema>;

function decodeSigningKey(value: string | undefined): Buffer | null {
  if (!value || value.length % 4 !== 0 || !BASE64_STANDARD_PATTERN.test(value)) {
    return null;
  }
  const key = Buffer.from(value, "base64");
  return key.length >= 32 ? key : null;
}

/**
 * Signing keys come only from server environment variables. Current signs and verifies;
 * previous stays accepted only while configured (rotation overlap). Any missing or malformed
 * key configuration fails closed.
 */
export function loadCsrfKeyRing(
  source: Record<string, string | undefined> = process.env,
): CsrfKeyRing {
  const currentId = source.CSRF_KEY_CURRENT_ID?.trim();
  const currentKey = decodeSigningKey(source.CSRF_KEY_CURRENT);
  if (!currentId || !KEY_ID_PATTERN.test(currentId) || !currentKey) {
    throw new CsrfConfigError("CSRF current signing key is missing or malformed.");
  }

  const previousIdRaw = source.CSRF_KEY_PREVIOUS_ID?.trim() ?? "";
  const previousKeyRaw = source.CSRF_KEY_PREVIOUS ?? "";
  let previous: CsrfKey | undefined;
  if (previousIdRaw.length > 0 || previousKeyRaw.length > 0) {
    if (!previousIdRaw || !KEY_ID_PATTERN.test(previousIdRaw)) {
      throw new CsrfConfigError("CSRF previous key id is malformed.");
    }
    const previousKey = decodeSigningKey(previousKeyRaw);
    if (!previousKey) {
      throw new CsrfConfigError("CSRF previous signing key is missing or malformed.");
    }
    if (previousIdRaw === currentId) {
      throw new CsrfConfigError("CSRF current and previous key ids must be distinct.");
    }
    previous = { kid: previousIdRaw, key: previousKey };
  }

  return { current: { kid: currentId, key: currentKey }, previous };
}

function hmac(key: Buffer, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function sessionBinding(key: Buffer, sessionTokenHash: string): string {
  return hmac(key, `csrf-session-binding:v1:${sessionTokenHash}`).toString("base64url");
}

function signPayload(key: Buffer, payloadPart: string): string {
  return hmac(key, `csrf-token:v1:${payloadPart}`).toString("base64url");
}

export function constantTimeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Mints a signed double-submit token bound to the session token hash. The raw session token
 * and token hash never appear in the token: the binding is a keyed HMAC derivation.
 */
export function issueCsrfToken(input: {
  sessionTokenHash: string;
  expiresAt: Date;
  keyRing: CsrfKeyRing;
  now?: Date;
}): string {
  const now = input.now ?? new Date();
  const exp = Math.floor(input.expiresAt.getTime() / 1000);
  if (exp <= Math.floor(now.getTime() / 1000)) {
    throw new CsrfConfigError("Cannot issue a CSRF token for a session that is already expiring.");
  }
  const { current } = input.keyRing;
  const payload: CsrfPayload = {
    v: 1,
    kid: current.kid,
    nonce: randomBytes(16).toString("base64url"),
    exp,
    sb: sessionBinding(current.key, input.sessionTokenHash),
  };
  const payloadPart = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${payloadPart}.${signPayload(current.key, payloadPart)}`;
}

export type CsrfVerificationResult =
  | { valid: true }
  | {
      valid: false;
      reason: "malformed" | "unknown_key" | "bad_signature" | "expired" | "session_mismatch";
    };

export function verifyCsrfToken(input: {
  token: string | null | undefined;
  sessionTokenHash: string;
  keyRing: CsrfKeyRing;
  now?: Date;
}): CsrfVerificationResult {
  const token = input.token;
  if (typeof token !== "string" || token.length === 0 || token.length > CSRF_TOKEN_MAX_LENGTH) {
    return { valid: false, reason: "malformed" };
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "malformed" };
  }
  const [payloadPart, signaturePart] = parts as [string, string];
  if (!BASE64URL_PATTERN.test(payloadPart) || !BASE64URL_PATTERN.test(signaturePart)) {
    return { valid: false, reason: "malformed" };
  }

  let payloadUnknown: unknown;
  try {
    payloadUnknown = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "malformed" };
  }
  const parsed = csrfPayloadSchema.safeParse(payloadUnknown);
  if (!parsed.success) {
    return { valid: false, reason: "malformed" };
  }
  const payload = parsed.data;

  const key =
    payload.kid === input.keyRing.current.kid
      ? input.keyRing.current
      : payload.kid === input.keyRing.previous?.kid
        ? input.keyRing.previous
        : undefined;
  if (!key) {
    return { valid: false, reason: "unknown_key" };
  }

  const expectedSignature = signPayload(key.key, payloadPart);
  if (!constantTimeEquals(signaturePart, expectedSignature)) {
    return { valid: false, reason: "bad_signature" };
  }

  const now = input.now ?? new Date();
  if (payload.exp <= Math.floor(now.getTime() / 1000)) {
    return { valid: false, reason: "expired" };
  }

  const expectedBinding = sessionBinding(key.key, input.sessionTokenHash);
  if (!constantTimeEquals(payload.sb, expectedBinding)) {
    return { valid: false, reason: "session_mismatch" };
  }

  return { valid: true };
}
