import type { NextRequest } from "next/server";
import { loginUser } from "@/server/auth/authService";
import { applyAuthCookies } from "@/server/auth/cookies";
import { getServerEnv } from "@/server/env";
import { apiRoute, dataResponse, parseJsonBody } from "@/server/http/api";
import { assertAllowedOrigin, getClientIp } from "@/server/http/request";
import { enforceRateLimit } from "@/server/services/rateLimiter";
import { loginInputSchema } from "@/shared/schemas/auth";

export const dynamic = "force-dynamic";

export const POST = apiRoute(async (request: NextRequest) => {
  const env = getServerEnv();
  assertAllowedOrigin(request, env.APP_ORIGIN, { required: true });
  await enforceRateLimit("login", `ip:${getClientIp(request)}`);
  const input = await parseJsonBody(request, loginInputSchema);
  const result = await loginUser(input);

  const response = dataResponse({ user: result.user, session: result.session });
  applyAuthCookies(response, result.cookies);
  return response;
});
