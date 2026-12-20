import { ERROR_CODES } from "@/shared/api/errors";
import { ApiError } from "./api";

/**
 * Public login/registration require an exact Origin match (required: true).
 * Cookie-authenticated mutations reject a mismatched Origin when one is sent and rely on the
 * session-bound CSRF token when it is absent (non-browser clients).
 */
export function assertAllowedOrigin(
  request: Request,
  appOrigin: string,
  options: { required: boolean } = { required: true },
): void {
  const origin = request.headers.get("origin");
  if (!origin) {
    if (options.required) {
      throw new ApiError(403, ERROR_CODES.ORIGIN_NOT_ALLOWED, "Request origin is not allowed.");
    }
    return;
  }
  if (origin !== appOrigin) {
    throw new ApiError(403, ERROR_CODES.ORIGIN_NOT_ALLOWED, "Request origin is not allowed.");
  }
}

// shortcut: client IP comes from the first X-Forwarded-For hop (set by Vercel); revisit if
// the app is ever self-hosted behind a different proxy chain.
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const firstHop = forwarded?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return (firstHop || realIp || "unknown").slice(0, 128);
}
