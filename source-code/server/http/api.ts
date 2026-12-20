import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { ERROR_CODES, type ErrorCode } from "@/shared/api/errors";
import type { ApiErrorBody, ApiErrorDetail, ApiSuccess } from "@/shared/api/envelope";
import { InvalidCursorError } from "@/shared/api/pagination";
import { EnvValidationError } from "@/server/env";
import { CsrfConfigError } from "@/server/auth/csrf";

const NO_STORE = "no-store";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly headers?: Record<string, string>;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    details?: unknown,
    headers?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.headers = headers;
  }
}

function withNoStore(headers?: Record<string, string>): Record<string, string> {
  return { "Cache-Control": NO_STORE, ...headers };
}

export function dataResponse<T>(
  data: T,
  init: { status?: number; headers?: Record<string, string> } = {},
): NextResponse<ApiSuccess<T>> {
  return NextResponse.json(
    { data },
    { status: init.status ?? 200, headers: withNoStore(init.headers) },
  );
}

export function errorResponse(
  status: number,
  code: ErrorCode,
  message: string,
  details?: unknown,
  headers?: Record<string, string>,
): NextResponse<ApiErrorBody> {
  const error = details === undefined ? { code, message } : { code, message, details };
  return NextResponse.json({ error }, { status, headers: withNoStore(headers) });
}

export function emptyResponse(status = 204): NextResponse<null> {
  return new NextResponse(null, { status, headers: { "Cache-Control": NO_STORE } });
}

export function zodIssuesToDetails(error: ZodError): ApiErrorDetail[] {
  return error.issues.map((issue) => ({
    ...(issue.path.length > 0 ? { path: issue.path.map(String).join(".") } : {}),
    message: issue.message,
  }));
}

export function parseWithSchema<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ApiError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      "Request validation failed.",
      zodIssuesToDetails(result.error),
    );
  }
  return result.data;
}

export async function parseJsonBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    ?.trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    throw new ApiError(
      415,
      ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
      "Content-Type must be application/json.",
    );
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    throw new ApiError(400, ERROR_CODES.INVALID_JSON, "Request body could not be read.");
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new ApiError(400, ERROR_CODES.INVALID_JSON, "Request body must be valid JSON.");
  }

  return parseWithSchema(schema, body);
}

/** Maps thrown errors to the standard envelope. Never returns stack traces or raw DB errors. */
export function handleApiError(error: unknown): NextResponse<ApiErrorBody> {
  if (error instanceof ApiError) {
    return errorResponse(error.status, error.code, error.message, error.details, error.headers);
  }
  if (error instanceof ZodError) {
    return errorResponse(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      "Request validation failed.",
      zodIssuesToDetails(error),
    );
  }
  if (error instanceof InvalidCursorError) {
    return errorResponse(400, ERROR_CODES.VALIDATION_ERROR, error.message);
  }
  if (error instanceof CsrfConfigError) {
    // Message only names the misconfigured key state, never key material.
    console.error("CSRF configuration error:", error.message);
    return errorResponse(503, ERROR_CODES.SERVICE_UNAVAILABLE, "Service temporarily unavailable.");
  }
  if (error instanceof EnvValidationError) {
    console.error("Environment configuration error:", error.message);
    return errorResponse(
      500,
      ERROR_CODES.INTERNAL_ERROR,
      "Something went wrong. Please try again.",
    );
  }
  console.error("Unhandled API error:", error instanceof Error ? error.name : "unknown");
  return errorResponse(500, ERROR_CODES.INTERNAL_ERROR, "Something went wrong. Please try again.");
}

type RouteHandler = (request: NextRequest) => Promise<NextResponse>;

/** Thin route wrapper: handler throws, wrapper maps to the standard error envelope. */
export function apiRoute(handler: RouteHandler): RouteHandler {
  return async (request: NextRequest) => {
    try {
      return await handler(request);
    } catch (error) {
      return handleApiError(error);
    }
  };
}
