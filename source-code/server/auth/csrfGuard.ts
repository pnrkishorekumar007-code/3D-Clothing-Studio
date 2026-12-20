import type { NextRequest } from "next/server";
import { ERROR_CODES } from "@/shared/api/errors";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME } from "@/shared/constants/limits";
import { ApiError } from "@/server/http/api";
import { constantTimeEquals, loadCsrfKeyRing, verifyCsrfToken } from "./csrf";

/**
 * Fail-closed verification for cookie-authenticated mutations: the X-CSRF-Token header and
 * CSRF cookie must match, the HMAC must verify with an active key id, the token must be
 * unexpired and the session binding must match the current session. Throws CsrfConfigError
 * (mapped to 503) when server keys are missing or malformed.
 */
export function requireCsrf(
  request: NextRequest,
  session: { tokenHash: string },
  now: Date = new Date(),
): void {
  const keyRing = loadCsrfKeyRing();
  const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME) ?? undefined;

  if (!cookieToken || !headerToken || !constantTimeEquals(cookieToken, headerToken)) {
    throw new ApiError(403, ERROR_CODES.CSRF_INVALID, "CSRF token is missing or invalid.");
  }

  const result = verifyCsrfToken({
    token: cookieToken,
    sessionTokenHash: session.tokenHash,
    keyRing,
    now,
  });
  if (!result.valid) {
    throw new ApiError(403, ERROR_CODES.CSRF_INVALID, "CSRF token is missing or invalid.");
  }
}
