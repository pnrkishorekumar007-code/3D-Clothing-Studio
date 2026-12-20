import type { NextResponse } from "next/server";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from "@/shared/constants/limits";

export { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME };

export function isProductionRuntime(): boolean {
  return process.env.NODE_ENV === "production";
}

type CookieAttributes = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
};

function sessionCookieAttributes(maxAge: number, secure: boolean): CookieAttributes {
  return { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge };
}

function csrfCookieAttributes(maxAge: number, secure: boolean): CookieAttributes {
  return { httpOnly: false, secure, sameSite: "lax", path: "/", maxAge };
}

/**
 * Session cookie: HttpOnly, Secure in production, SameSite=Lax, Path=/, no Domain,
 * Max-Age aligned with the fixed seven-day lifetime. CSRF cookie: readable by the app
 * (non-HttpOnly) for the signed double-submit token, same scope attributes.
 */
export function applyAuthCookies(
  response: NextResponse,
  values: { sessionToken: string; csrfToken: string; maxAgeSeconds: number },
  secure = isProductionRuntime(),
): void {
  response.cookies.set(
    SESSION_COOKIE_NAME,
    values.sessionToken,
    sessionCookieAttributes(values.maxAgeSeconds, secure),
  );
  response.cookies.set(
    CSRF_COOKIE_NAME,
    values.csrfToken,
    csrfCookieAttributes(values.maxAgeSeconds, secure),
  );
}

export function clearAuthCookies(response: NextResponse, secure = isProductionRuntime()): void {
  const expired = new Date(0);
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    ...sessionCookieAttributes(0, secure),
    expires: expired,
  });
  response.cookies.set(CSRF_COOKIE_NAME, "", {
    ...csrfCookieAttributes(0, secure),
    expires: expired,
  });
}
