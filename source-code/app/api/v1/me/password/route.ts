import type { NextRequest } from "next/server";
import { changePassword } from "@/server/auth/authService";
import { applyAuthCookies } from "@/server/auth/cookies";
import { authenticateMutation } from "@/server/auth/guards";
import { apiRoute, dataResponse, parseJsonBody } from "@/server/http/api";
import { enforceRateLimit } from "@/server/services/rateLimiter";
import { changePasswordInputSchema } from "@/shared/schemas/auth";

export const dynamic = "force-dynamic";

export const PATCH = apiRoute(async (request: NextRequest) => {
  const { auth } = await authenticateMutation(request);
  await enforceRateLimit("passwordChange", `user:${auth.user.id}`);
  const input = await parseJsonBody(request, changePasswordInputSchema);
  const result = await changePassword(input, auth.session, auth.user.id);

  // New session + CSRF cookies replace the rotated session's credentials.
  const response = dataResponse({ user: result.user, session: result.session });
  applyAuthCookies(response, result.cookies);
  return response;
});
