import type { NextRequest } from "next/server";
import { updateDisplayName } from "@/server/auth/authService";
import { authenticateMutation } from "@/server/auth/guards";
import { requireUser } from "@/server/auth/session";
import { apiRoute, dataResponse, parseJsonBody } from "@/server/http/api";
import { updateMeInputSchema } from "@/shared/schemas/auth";

export const dynamic = "force-dynamic";

export const GET = apiRoute(async (request: NextRequest) => {
  const auth = await requireUser(request);
  return dataResponse(auth.user);
});

export const PATCH = apiRoute(async (request: NextRequest) => {
  const { auth } = await authenticateMutation(request);
  const input = await parseJsonBody(request, updateMeInputSchema);
  const user = await updateDisplayName(auth.user.id, input);
  return dataResponse(user);
});
