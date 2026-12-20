import type { NextRequest } from "next/server";
import { getServerEnv } from "@/server/env";
import { assertAllowedOrigin } from "@/server/http/request";
import { requireCsrf } from "./csrfGuard";
import { requireUser, type AuthenticatedSession } from "./session";

/**
 * Cookie-authenticated mutation guard shared by /me* routes:
 * session must be active (401), Origin must match when sent (403), CSRF must verify (403).
 */
export async function authenticateMutation(
  request: NextRequest,
  now: Date = new Date(),
): Promise<{ auth: AuthenticatedSession }> {
  const env = getServerEnv();
  const auth = await requireUser(request, now);
  assertAllowedOrigin(request, env.APP_ORIGIN, { required: false });
  requireCsrf(request, auth.session, now);
  return { auth };
}
