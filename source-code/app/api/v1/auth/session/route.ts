import type { NextRequest } from "next/server";
import { ApiError, apiRoute, dataResponse } from "@/server/http/api";
import { getSessionFromRequest, toSessionSummary } from "@/server/auth/session";
import { ERROR_CODES } from "@/shared/api/errors";

export const dynamic = "force-dynamic";

export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await getSessionFromRequest(request);
  if (!auth) {
    throw new ApiError(401, ERROR_CODES.UNAUTHENTICATED, "Authentication required.");
  }
  return dataResponse({ user: auth.user, session: toSessionSummary(auth.session) });
});
