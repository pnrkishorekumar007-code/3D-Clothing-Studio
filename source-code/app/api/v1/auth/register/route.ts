import type { NextRequest } from "next/server";
import { registerUser } from "@/server/auth/authService";
import { getServerEnv } from "@/server/env";
import { apiRoute, dataResponse, parseJsonBody } from "@/server/http/api";
import { assertAllowedOrigin, getClientIp } from "@/server/http/request";
import { enforceRateLimit } from "@/server/services/rateLimiter";
import { registerInputSchema } from "@/shared/schemas/auth";

export const dynamic = "force-dynamic";

export const POST = apiRoute(async (request: NextRequest) => {
  const env = getServerEnv();
  assertAllowedOrigin(request, env.APP_ORIGIN, { required: true });
  await enforceRateLimit("register", `ip:${getClientIp(request)}`);
  const input = await parseJsonBody(request, registerInputSchema);
  const result = await registerUser(input);
  return dataResponse(result, { status: 201 });
});
