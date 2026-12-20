import type { NextRequest } from "next/server";
import { updateThemePreference } from "@/server/auth/authService";
import { authenticateMutation } from "@/server/auth/guards";
import { apiRoute, dataResponse, parseJsonBody } from "@/server/http/api";
import { updatePreferencesInputSchema } from "@/shared/schemas/auth";

export const dynamic = "force-dynamic";

export const PATCH = apiRoute(async (request: NextRequest) => {
  const { auth } = await authenticateMutation(request);
  const input = await parseJsonBody(request, updatePreferencesInputSchema);
  const user = await updateThemePreference(auth.user.id, input);
  return dataResponse(user);
});
