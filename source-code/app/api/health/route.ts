import { getPrisma } from "@/server/db/prisma";
import { apiRoute, dataResponse, errorResponse } from "@/server/http/api";
import { ERROR_CODES } from "@/shared/api/errors";

export const dynamic = "force-dynamic";

const GET = apiRoute(async () => {
  try {
    await getPrisma().$queryRaw`SELECT 1`;
  } catch (error) {
    console.error(
      "Health check database ping failed:",
      error instanceof Error ? error.name : "unknown",
    );
    return errorResponse(503, ERROR_CODES.SERVICE_UNAVAILABLE, "Service temporarily unavailable.");
  }

  return dataResponse({ status: "ok", database: "ok", timestamp: new Date().toISOString() });
});

export { GET };
