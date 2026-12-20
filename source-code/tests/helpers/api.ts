import { NextRequest } from "next/server";
import { vi } from "vitest";
import { getPrisma } from "@/server/db/prisma";
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, SESSION_COOKIE_NAME } from "@/shared/constants/limits";

export const APP_ORIGIN = "http://localhost:3000";
export const TEST_PASSWORD = "correct horse battery staple";
export const NEW_PASSWORD = "a brand new passphrase 42";

export type CookieJar = Record<string, string>;

export type ApiResult<T = Record<string, unknown>> = {
  status: number;
  body: T;
  cookies: CookieJar;
  setCookieHeaders: string[];
  headers: Headers;
};

export function makeRequest(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    rawBody?: string;
    contentType?: string | null;
    cookies?: CookieJar;
    csrf?: string;
    origin?: string | null;
    ip?: string;
    headers?: Record<string, string>;
  } = {},
): NextRequest {
  const method =
    options.method ??
    (options.body !== undefined || options.rawBody !== undefined ? "POST" : "GET");
  const headers = new Headers(options.headers);
  if (options.body !== undefined || options.rawBody !== undefined) {
    headers.set("content-type", options.contentType ?? "application/json");
  }
  if (options.origin !== null) {
    headers.set("origin", options.origin ?? APP_ORIGIN);
  }
  headers.set("x-forwarded-for", options.ip ?? "198.51.100.10");
  if (options.cookies && Object.keys(options.cookies).length > 0) {
    headers.set(
      "cookie",
      Object.entries(options.cookies)
        .map(([name, value]) => `${name}=${value}`)
        .join("; "),
    );
  }
  if (options.csrf !== undefined) {
    headers.set(CSRF_HEADER_NAME, options.csrf);
  }
  const body =
    options.rawBody !== undefined
      ? options.rawBody
      : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined;
  return new NextRequest(new URL(path, APP_ORIGIN), { method, headers, body });
}

export function readSetCookies(response: Response): { cookies: CookieJar; raw: string[] } {
  const raw = response.headers.getSetCookie();
  const cookies: CookieJar = {};
  for (const header of raw) {
    const first = header.split(";")[0] ?? "";
    const separator = first.indexOf("=");
    if (separator <= 0) continue;
    const name = first.slice(0, separator).trim();
    const value = first.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      cookies[name] = value;
    }
  }
  return { cookies, raw };
}

export async function call<T = Record<string, unknown>>(
  handler: (request: NextRequest) => Promise<Response> | Response,
  request: NextRequest,
): Promise<ApiResult<T>> {
  const response = await handler(request);
  const text = await response.text();
  const body = text.length > 0 ? (JSON.parse(text) as T) : (null as T);
  const { cookies, raw } = readSetCookies(response);
  return {
    status: response.status,
    body,
    cookies,
    setCookieHeaders: raw,
    headers: response.headers,
  };
}

export function authCookies(cookies: CookieJar): { session: string; csrf: string; jar: CookieJar } {
  const session = cookies[SESSION_COOKIE_NAME] ?? "";
  const csrf = cookies[CSRF_COOKIE_NAME] ?? "";
  return { session, csrf, jar: { [SESSION_COOKIE_NAME]: session, [CSRF_COOKIE_NAME]: csrf } };
}

export function cookieHeader(setCookieHeaders: string[], name: string): string {
  return setCookieHeaders.find((header) => header.startsWith(`${name}=`)) ?? "";
}

let ipCounter = 0;
export function nextIp(): string {
  ipCounter += 1;
  return `198.51.${Math.floor(ipCounter / 250)}.${(ipCounter % 250) + 1}`;
}

/** Refuses to let integration tests touch anything except the dedicated test database. */
export function assertTestDatabase(url = process.env.DATABASE_URL): void {
  let name: string | null = null;
  try {
    name = url ? decodeURIComponent(new URL(url).pathname.replace(/^\/+/u, "")) : null;
  } catch {
    name = null;
  }
  if (name !== "clothing_studio_test") {
    throw new Error(
      `Refusing to run database tests: DATABASE_URL must target the clothing_studio_test database (got ${name ?? "none"}).`,
    );
  }
}

export async function truncateAll(): Promise<void> {
  assertTestDatabase();
  await getPrisma().$executeRawUnsafe(
    "TRUNCATE TABLE internal_rate_limit_buckets, exports, design_configurations, projects, uploaded_assets, sessions, textures, garment_model_versions, garment_models, materials, product_categories, users RESTART IDENTITY CASCADE",
  );
}

export async function registerViaApi(email: string, password = TEST_PASSWORD, ip = nextIp()) {
  const { POST } = await import("@/app/api/v1/auth/register/route");
  return call(
    POST,
    makeRequest("/api/v1/auth/register", {
      body: { displayName: "Test User", email, password },
      ip,
    }),
  );
}

export async function loginViaApi(email: string, password = TEST_PASSWORD, ip = nextIp()) {
  const { POST } = await import("@/app/api/v1/auth/login/route");
  return call(POST, makeRequest("/api/v1/auth/login", { body: { email, password }, ip }));
}

export async function createAccountAndLogin(email = "ada@example.com", password = TEST_PASSWORD) {
  await registerViaApi(email, password);
  const login = await loginViaApi(email, password);
  const auth = authCookies(login.cookies);
  return { login, ...auth };
}

/** Replaces individual process.env keys for the duration of a test body. */
export async function withEnv(
  overrides: Record<string, string | undefined>,
  run: () => Promise<void>,
): Promise<void> {
  const previous = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  try {
    await run();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

export function spyOnConsoleErrors() {
  return vi.spyOn(console, "error").mockImplementation(() => {});
}
