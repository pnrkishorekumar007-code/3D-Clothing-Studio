import type { NextRequest } from "next/server";
import { logoutSession } from "@/server/auth/authService";
import { clearAuthCookies } from "@/server/auth/cookies";
import { requireCsrf } from "@/server/auth/csrfGuard";
import { getSessionFromRequest } from "@/server/auth/session";
import { getServerEnv } from "@/server/env";
import { apiRoute, emptyResponse } from "@/server/http/api";
import { assertAllowedOrigin } from "@/server/http/request";

export const dynamic = "force-dynamic";

/**
 * Idempotent logout: an active session is CSRF-verified and revoked, then cookies are
 * cleared (204). An already signed-out/expired request just clears cookies (204).
 */
export const POST = apiRoute(async (request: NextRequest) => {
  const env = getServerEnv();
  const auth = await getSessionFromRequest(request);
  assertAllowedOrigin(request, env.APP_ORIGIN, { required: false });

  if (auth) {
    requireCsrf(request, auth.session);
    await logoutSession(auth.session.id);
  }

  const response = emptyResponse();
  clearAuthCookies(response);
  return response;
});
