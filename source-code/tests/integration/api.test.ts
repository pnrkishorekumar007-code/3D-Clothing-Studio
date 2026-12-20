import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as healthGET } from "@/app/api/health/route";
import { POST as registerPOST } from "@/app/api/v1/auth/register/route";
import { POST as logoutPOST } from "@/app/api/v1/auth/logout/route";
import { GET as sessionGET } from "@/app/api/v1/auth/session/route";
import { GET as meGET, PATCH as mePATCH } from "@/app/api/v1/me/route";
import { PATCH as preferencesPATCH } from "@/app/api/v1/me/preferences/route";
import { PATCH as passwordPATCH } from "@/app/api/v1/me/password/route";
import { getPrisma } from "@/server/db/prisma";
import { loadCsrfKeyRing } from "@/server/auth/csrf";
import {
  CSRF_COOKIE_NAME,
  CSRF_HEADER_NAME,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from "@/shared/constants/limits";
import {
  APP_ORIGIN,
  NEW_PASSWORD,
  TEST_PASSWORD,
  assertTestDatabase,
  authCookies,
  call,
  cookieHeader,
  createAccountAndLogin,
  loginViaApi,
  makeRequest,
  nextIp,
  registerViaApi,
  spyOnConsoleErrors,
  truncateAll,
  withEnv,
} from "../helpers/api";

const db = () => getPrisma();

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function mutableMutation(
  path: string,
  auth: { session: string; csrf: string },
  extra: {
    body?: unknown;
    rawBody?: string;
    cookieOverrides?: Record<string, string>;
    csrfOverride?: string | null;
  } = {},
) {
  const jar: Record<string, string> = {
    [SESSION_COOKIE_NAME]: auth.session,
    [CSRF_COOKIE_NAME]: auth.csrf,
    ...(extra.cookieOverrides ?? {}),
  };
  return makeRequest(path, {
    method: "PATCH",
    body: extra.body,
    rawBody: extra.rawBody,
    cookies: jar,
    csrf: extra.csrfOverride === null ? undefined : (extra.csrfOverride ?? auth.csrf),
  });
}

beforeEach(async () => {
  assertTestDatabase();
  await truncateAll();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/health", () => {
  it("pings Neon/Postgres and returns the standard success envelope with no-store", async () => {
    const result = await call(healthGET, makeRequest("/api/health"));
    expect(result.status).toBe(200);
    expect(Object.keys(result.body)).toEqual(["data"]);
    const data = (result.body as { data: Record<string, unknown> }).data;
    expect(data.status).toBe("ok");
    expect(data.database).toBe("ok");
    expect(Date.parse(String(data.timestamp))).not.toBeNaN();
    expect(result.headers.get("cache-control")).toBe("no-store");
  });
});

describe("POST /api/v1/auth/register", () => {
  it("creates the user with bcrypt hash only, no session, and returns the generic message", async () => {
    const ip = nextIp();
    const result = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", {
        body: {
          displayName: "  Ada Lovelace ",
          email: "  Ada@Example.COM ",
          password: TEST_PASSWORD,
        },
        ip,
      }),
    );
    expect(result.status).toBe(201);
    expect(result.body).toEqual({
      data: { message: "Registration received. You can sign in now." },
    });
    expect(result.setCookieHeaders).toHaveLength(0);

    const user = await db().user.findUniqueOrThrow({ where: { email: "ada@example.com" } });
    expect(user.displayName).toBe("Ada Lovelace");
    expect(user.passwordHash).toMatch(/^\$2[aby]\$10\$/);
    expect(user.passwordHash).not.toContain(TEST_PASSWORD);
    expect(user.role).toBe("user");
    expect(await db().session.count()).toBe(0);
  });

  it("gives an existing email the identical generic response without creating a session or altering the account", async () => {
    const first = await registerViaApi("ada@example.com");
    const original = await db().user.findUniqueOrThrow({ where: { email: "ada@example.com" } });
    const second = await registerViaApi("ADA@example.com", "another different passphrase");
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body).toEqual(first.body);
    expect(second.setCookieHeaders).toHaveLength(0);
    expect(await db().user.count()).toBe(1);
    const after = await db().user.findUniqueOrThrow({ where: { email: "ada@example.com" } });
    expect(after.passwordHash).toBe(original.passwordHash);
    expect(await db().session.count()).toBe(0);
    // The original password still signs in; the duplicate attempt's password does not.
    expect((await loginViaApi("ada@example.com", TEST_PASSWORD)).status).toBe(200);
    expect((await loginViaApi("ada@example.com", "another different passphrase")).status).toBe(401);
  });

  it("returns opaque validation errors for bad payloads and rejects malformed JSON and content types", async () => {
    const ip = nextIp();
    const weak = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", {
        body: { displayName: "", email: "not-an-email", password: "short" },
        ip,
      }),
    );
    expect(weak.status).toBe(400);
    const weakBody = weak.body as {
      error: { code: string; message: string; details: Array<{ path: string; message: string }> };
    };
    expect(weakBody.error.code).toBe("validation_error");
    expect(weakBody.error.details.map((detail) => detail.path).sort()).toEqual([
      "displayName",
      "email",
      "password",
    ]);
    expect(JSON.stringify(weak.body)).not.toContain("stack");
    expect(weak.setCookieHeaders).toHaveLength(0);

    const invalidJson = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", { rawBody: "{not json", ip }),
    );
    expect(invalidJson.status).toBe(400);
    expect((invalidJson.body as { error: { code: string } }).error.code).toBe("invalid_json");

    const wrongType = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", {
        rawBody: "email=a",
        contentType: "application/x-www-form-urlencoded",
        ip,
      }),
    );
    expect(wrongType.status).toBe(415);
    expect((wrongType.body as { error: { code: string } }).error.code).toBe(
      "unsupported_media_type",
    );
    expect(wrongType.headers.get("cache-control")).toBe("no-store");

    expect(await db().user.count()).toBe(0);
  });

  it("requires the exact APP_ORIGIN on public state-changing requests", async () => {
    const body = { displayName: "A", email: "a@example.com", password: TEST_PASSWORD };
    const missing = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", { body, origin: null, ip: nextIp() }),
    );
    expect(missing.status).toBe(403);
    expect((missing.body as { error: { code: string } }).error.code).toBe("origin_not_allowed");
    const evil = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", { body, origin: "https://evil.example", ip: nextIp() }),
    );
    expect(evil.status).toBe(403);
    expect(await db().user.count()).toBe(0);
  });

  it("enforces the register rate limit per IP and stores only hashed subjects in the internal table", async () => {
    const ip = nextIp();
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const ok = await call(
        registerPOST,
        makeRequest("/api/v1/auth/register", {
          body: { displayName: "A", email: `u${attempt}@example.com`, password: TEST_PASSWORD },
          ip,
        }),
      );
      expect(ok.status).toBe(201);
    }
    const limited = await call(
      registerPOST,
      makeRequest("/api/v1/auth/register", {
        body: { displayName: "A", email: "u5@example.com", password: TEST_PASSWORD },
        ip,
      }),
    );
    expect(limited.status).toBe(429);
    const error = (
      limited.body as {
        error: { code: string; message: string; details: { retryAfterSeconds: number } };
      }
    ).error;
    expect(error.code).toBe("rate_limited");
    expect(error.details.retryAfterSeconds).toBeGreaterThan(0);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(limited.headers.get("cache-control")).toBe("no-store");
    expect(await db().user.count()).toBe(4);

    const buckets = await db().internalRateLimitBucket.findMany({ where: { scope: "register" } });
    expect(buckets).toHaveLength(1);
    expect(buckets[0]!.subjectHash).toMatch(/^[0-9a-f]{64}$/);
    expect(buckets[0]!.subjectHash).toBe(sha256(`rate-limit:v1:register:ip:${ip}`));
    expect(JSON.stringify(buckets)).not.toContain(ip);
    expect(buckets[0]!.count).toBe(5);

    // A different IP is unaffected.
    const otherIp = await registerViaApi("other@example.com", TEST_PASSWORD, nextIp());
    expect(otherIp.status).toBe(201);
  });
});

describe("POST /api/v1/auth/login and session cookies", () => {
  it("issues an opaque session cookie and a session-bound CSRF cookie; only hashes are stored", async () => {
    const email = "grace@example.com";
    await registerViaApi(email);
    const login = await loginViaApi(email);
    expect(login.status).toBe(200);
    const data = (
      login.body as {
        data: { user: Record<string, unknown>; session: { expiresAt: string; createdAt: string } };
      }
    ).data;
    expect(Object.keys(login.body)).toEqual(["data"]);
    expect(data.user.email).toBe(email);
    expect(data.user).not.toHaveProperty("passwordHash");
    expect(Object.keys(data.user).sort()).toEqual([
      "createdAt",
      "displayName",
      "email",
      "emailVerifiedAt",
      "id",
      "role",
      "themePreference",
      "updatedAt",
    ]);
    expect(Date.parse(data.session.expiresAt) - Date.parse(data.session.createdAt)).toBe(
      SESSION_TTL_MS,
    );

    const sessionHeader = cookieHeader(login.setCookieHeaders, SESSION_COOKIE_NAME);
    const csrfHeader = cookieHeader(login.setCookieHeaders, CSRF_COOKIE_NAME);
    const sessionToken = authCookies(login.cookies).session;
    const csrfToken = authCookies(login.cookies).csrf;
    expect(sessionToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(csrfToken.split(".")).toHaveLength(2);
    expect(csrfToken).not.toContain(sessionToken);

    expect(sessionHeader).toMatch(/;\s*HttpOnly(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*SameSite=Lax(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*Path=\/(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*Max-Age=604800(?:;|$)/i);
    expect(sessionHeader).not.toMatch(/;\s*Domain=/i);
    expect(sessionHeader).not.toMatch(/;\s*Secure/i);

    expect(csrfHeader).not.toMatch(/;\s*HttpOnly/i);
    expect(csrfHeader).toMatch(/;\s*SameSite=Lax(?:;|$)/i);
    expect(csrfHeader).toMatch(/;\s*Path=\/(?:;|$)/i);
    expect(csrfHeader).toMatch(/;\s*Max-Age=604800(?:;|$)/i);

    const rows = await db().session.findMany();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.tokenHash).toBe(sha256(sessionToken));
    expect(rows[0]!.tokenHash).not.toBe(sessionToken);
    expect(JSON.stringify(rows)).not.toContain(sessionToken);
    const userRow = await db().user.findFirstOrThrow();
    expect(JSON.stringify(userRow)).not.toContain(TEST_PASSWORD);
    expect(JSON.stringify(userRow)).not.toContain(sessionToken);

    const me = await call(
      meGET,
      makeRequest("/api/v1/me", { cookies: authCookies(login.cookies).jar }),
    );
    expect(me.status).toBe(200);
    expect((me.body as { data: Record<string, unknown> }).data.email).toBe(email);
  });

  it("returns the same 401 envelope for unknown email, wrong password, and soft-deleted users", async () => {
    await registerViaApi("known@example.com");
    const wrong = await loginViaApi("known@example.com", "wrong password value");
    const unknown = await loginViaApi("nobody@example.com", "wrong password value");
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body).toEqual({
      error: { code: "invalid_credentials", message: "Invalid email or password." },
    });
    expect(wrong.setCookieHeaders).toHaveLength(0);
    expect(unknown.setCookieHeaders).toHaveLength(0);
    expect(await db().session.count()).toBe(0);

    await db().user.update({
      where: { email: "known@example.com" },
      data: { deletedAt: new Date() },
    });
    const deleted = await loginViaApi("known@example.com");
    expect(deleted.status).toBe(401);
    expect(deleted.body).toEqual(wrong.body);
    expect(await db().session.count()).toBe(0);
  });

  it("rate limits repeated login failures per IP", async () => {
    await registerViaApi("target@example.com");
    const ip = nextIp();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const failed = await loginViaApi("target@example.com", "wrong password value", ip);
      expect(failed.status).toBe(401);
    }
    const blocked = await loginViaApi("target@example.com", TEST_PASSWORD, ip);
    expect(blocked.status).toBe(429);
    expect((blocked.body as { error: { code: string } }).error.code).toBe("rate_limited");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(blocked.setCookieHeaders).toHaveLength(0);
    expect(await db().session.count()).toBe(0);
  });
});

describe("GET /api/v1/auth/session and custom session lifecycle", () => {
  it("resolves active sessions and rejects missing, malformed, hashed-token, expired, revoked, and deleted-user sessions", async () => {
    const { login, jar, session, csrf } = await createAccountAndLogin("life@example.com");
    const valid = await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }));
    expect(valid.status).toBe(200);
    expect(valid.body).toEqual(login.body);

    expect((await call(sessionGET, makeRequest("/api/v1/auth/session"))).status).toBe(401);
    expect(
      (
        await call(
          sessionGET,
          makeRequest("/api/v1/auth/session", {
            cookies: { [SESSION_COOKIE_NAME]: "not-a-token" },
          }),
        )
      ).status,
    ).toBe(401);
    // Presenting the stored hash as a cookie must not authenticate.
    const hashAsCookie = await call(
      sessionGET,
      makeRequest("/api/v1/auth/session", { cookies: { [SESSION_COOKIE_NAME]: sha256(session) } }),
    );
    expect(hashAsCookie.status).toBe(401);
    expect(hashAsCookie.setCookieHeaders).toHaveLength(0);
    expect(hashAsCookie.body).toEqual({
      error: { code: "unauthenticated", message: "Authentication required." },
    });

    // Reading a session never extends its fixed expiry.
    const rowBefore = await db().session.findFirstOrThrow();
    await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }));
    const rowAfter = await db().session.findFirstOrThrow();
    expect(rowAfter.expiresAt.getTime()).toBe(rowBefore.expiresAt.getTime());
    expect(rowAfter.createdAt.getTime()).toBe(rowBefore.createdAt.getTime());
    expect(rowAfter.tokenHash).toBe(rowBefore.tokenHash);

    // Expired: rejected without deleting the row and without sliding. The CHECK constraint
    // still enforces expires_at > created_at, so both timestamps move to the past together.
    const expiredAt = new Date(Date.now() - 60_000);
    await db().session.update({
      where: { id: rowBefore.id },
      data: { createdAt: new Date(expiredAt.getTime() - SESSION_TTL_MS), expiresAt: expiredAt },
    });
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }))).status,
    ).toBe(401);
    expect(await db().session.count()).toBe(1);

    // Revoked: rejected.
    await db().session.update({
      where: { id: rowBefore.id },
      data: { expiresAt: rowBefore.expiresAt, revokedAt: new Date() },
    });
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }))).status,
    ).toBe(401);

    // Deleted user: rejected even if the session row itself is active.
    await db().session.update({ where: { id: rowBefore.id }, data: { revokedAt: null } });
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }))).status,
    ).toBe(200);
    await db().user.update({
      where: { email: "life@example.com" },
      data: { deletedAt: new Date() },
    });
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }))).status,
    ).toBe(401);
    void csrf;
  });

  it("uses production cookie flags (Secure, HttpOnly, SameSite=Lax, no Domain) when requested", async () => {
    const { applyAuthCookies } = await import("@/server/auth/cookies");
    const { NextResponse } = await import("next/server");
    const response = NextResponse.json({ data: null });
    applyAuthCookies(
      response,
      { sessionToken: "s".repeat(43), csrfToken: "c.d", maxAgeSeconds: 3600 },
      true,
    );
    const sessionHeader = cookieHeader(response.headers.getSetCookie(), SESSION_COOKIE_NAME);
    const csrfHeader = cookieHeader(response.headers.getSetCookie(), CSRF_COOKIE_NAME);
    expect(sessionHeader).toMatch(/;\s*Secure(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*HttpOnly(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*SameSite=Lax(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*Path=\/(?:;|$)/i);
    expect(sessionHeader).toMatch(/;\s*Max-Age=3600(?:;|$)/i);
    expect(sessionHeader).not.toMatch(/;\s*Domain=/i);
    expect(csrfHeader).toMatch(/;\s*Secure(?:;|$)/i);
    expect(csrfHeader).not.toMatch(/;\s*HttpOnly/i);
  });
});

describe("POST /api/v1/auth/logout", () => {
  it("requires CSRF for an active session, revokes it, clears cookies, and stays idempotent", async () => {
    const { jar, session, csrf } = await createAccountAndLogin("logout@example.com");
    const noCsrf = await call(
      logoutPOST,
      makeRequest("/api/v1/auth/logout", { method: "POST", cookies: jar }),
    );
    expect(noCsrf.status).toBe(403);
    expect((noCsrf.body as { error: { code: string } }).error.code).toBe("csrf_invalid");
    expect((await db().session.findFirstOrThrow()).revokedAt).toBeNull();
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }))).status,
    ).toBe(200);

    const wrongOrigin = await call(
      logoutPOST,
      makeRequest("/api/v1/auth/logout", {
        method: "POST",
        cookies: jar,
        csrf,
        origin: "https://evil.example",
      }),
    );
    expect(wrongOrigin.status).toBe(403);
    expect((wrongOrigin.body as { error: { code: string } }).error.code).toBe("origin_not_allowed");
    expect((await db().session.findFirstOrThrow()).revokedAt).toBeNull();

    const ok = await call(
      logoutPOST,
      makeRequest("/api/v1/auth/logout", { method: "POST", cookies: jar, csrf }),
    );
    expect(ok.status).toBe(204);
    expect(ok.body).toBeNull();
    const clearedSession = cookieHeader(ok.setCookieHeaders, SESSION_COOKIE_NAME);
    const clearedCsrf = cookieHeader(ok.setCookieHeaders, CSRF_COOKIE_NAME);
    expect(clearedSession).toMatch(/;\s*Max-Age=0(?:;|$)/i);
    expect(clearedCsrf).toMatch(/;\s*Max-Age=0(?:;|$)/i);
    expect((await db().session.findFirstOrThrow()).revokedAt).not.toBeNull();
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: jar }))).status,
    ).toBe(401);

    // Replaying the old cookies is now an idempotent 204 that clears cookies again.
    const replay = await call(
      logoutPOST,
      makeRequest("/api/v1/auth/logout", { method: "POST", cookies: jar }),
    );
    expect(replay.status).toBe(204);
    expect(cookieHeader(replay.setCookieHeaders, SESSION_COOKIE_NAME)).toMatch(
      /;\s*Max-Age=0(?:;|$)/i,
    );
    void session;
  });

  it("clears cookies idempotently with no session and still rejects a mismatched Origin", async () => {
    const none = await call(
      logoutPOST,
      makeRequest("/api/v1/auth/logout", { method: "POST", origin: null }),
    );
    expect(none.status).toBe(204);
    expect(cookieHeader(none.setCookieHeaders, SESSION_COOKIE_NAME)).toMatch(
      /;\s*Max-Age=0(?:;|$)/i,
    );
    const wrongOrigin = await call(
      logoutPOST,
      makeRequest("/api/v1/auth/logout", { method: "POST", origin: "https://evil.example" }),
    );
    expect(wrongOrigin.status).toBe(403);
    expect((wrongOrigin.body as { error: { code: string } }).error.code).toBe("origin_not_allowed");
    void APP_ORIGIN;
  });
});

describe("GET /api/v1/me, PATCH /api/v1/me, PATCH /api/v1/me/preferences", () => {
  it("requires an active session and CSRF+Origin checks on mutations", async () => {
    const { jar, csrf } = await createAccountAndLogin("me@example.com");
    expect((await call(meGET, makeRequest("/api/v1/me"))).status).toBe(401);
    expect(
      (
        await call(
          mePATCH,
          makeRequest("/api/v1/me", {
            method: "PATCH",
            body: { displayName: "X" },
            origin: APP_ORIGIN,
          }),
        )
      ).status,
    ).toBe(401);

    const missingBoth = await call(
      mePATCH,
      makeRequest("/api/v1/me", {
        method: "PATCH",
        body: { displayName: "X" },
        cookies: { [SESSION_COOKIE_NAME]: jar[SESSION_COOKIE_NAME]! },
      }),
    );
    expect(missingBoth.status).toBe(403);
    expect((missingBoth.body as { error: { code: string } }).error.code).toBe("csrf_invalid");

    const mismatch = await call(
      mePATCH,
      mutableMutation(
        "/api/v1/me",
        { session: jar[SESSION_COOKIE_NAME]!, csrf },
        { body: { displayName: "X" }, csrfOverride: `${csrf}x` },
      ),
    );
    expect(mismatch.status).toBe(403);
    expect((mismatch.body as { error: { code: string } }).error.code).toBe("csrf_invalid");

    const tampered = await call(
      mePATCH,
      mutableMutation(
        "/api/v1/me",
        { session: jar[SESSION_COOKIE_NAME]!, csrf },
        {
          body: { displayName: "X" },
          csrfOverride: `${csrf.slice(0, -1)}${csrf.endsWith("A") ? "B" : "A"}`,
        },
      ),
    );
    expect(tampered.status).toBe(403);

    const evilOrigin = await call(
      mePATCH,
      makeRequest("/api/v1/me", {
        method: "PATCH",
        body: { displayName: "X" },
        cookies: jar,
        csrf,
        origin: "https://evil.example",
      }),
    );
    expect(evilOrigin.status).toBe(403);
    expect((evilOrigin.body as { error: { code: string } }).error.code).toBe("origin_not_allowed");

    const unchanged = await db().user.findFirstOrThrow();
    expect(unchanged.displayName).toBe("Test User");

    const ok = await call(
      mePATCH,
      mutableMutation(
        "/api/v1/me",
        { session: jar[SESSION_COOKIE_NAME]!, csrf },
        { body: { displayName: "  Ada Byron " } },
      ),
    );
    expect(ok.status).toBe(200);
    expect((ok.body as { data: { displayName: string } }).data.displayName).toBe("Ada Byron");
    expect((await db().user.findFirstOrThrow()).displayName).toBe("Ada Byron");

    const invalid = await call(
      mePATCH,
      mutableMutation(
        "/api/v1/me",
        { session: jar[SESSION_COOKIE_NAME]!, csrf },
        { body: { displayName: "" } },
      ),
    );
    expect(invalid.status).toBe(400);
    expect(
      (invalid.body as { error: { code: string; details: Array<{ path: string }> } }).error.code,
    ).toBe("validation_error");
    expect(
      (invalid.body as { error: { details: Array<{ path: string }> } }).error.details[0]!.path,
    ).toBe("displayName");
  });

  it("binds the CSRF token to the session so another session's token is rejected", async () => {
    const first = await createAccountAndLogin("bind@example.com");
    const secondLogin = await loginViaApi("bind@example.com");
    const second = authCookies(secondLogin.cookies);

    const crossSession = await call(
      mePATCH,
      makeRequest("/api/v1/me", {
        method: "PATCH",
        body: { displayName: "Cross" },
        cookies: { [SESSION_COOKIE_NAME]: first.session, [CSRF_COOKIE_NAME]: first.csrf },
        csrf: second.csrf,
      }),
    );
    expect(crossSession.status).toBe(403);

    // First session's cookie with second session's token also fails.
    const swapped = await call(
      mePATCH,
      makeRequest("/api/v1/me", {
        method: "PATCH",
        body: { displayName: "Cross" },
        cookies: { [SESSION_COOKIE_NAME]: second.session, [CSRF_COOKIE_NAME]: first.csrf },
        csrf: first.csrf,
      }),
    );
    expect(swapped.status).toBe(403);
    expect((await db().user.findFirstOrThrow()).displayName).toBe("Test User");
  });

  it("updates theme preferences and validates values", async () => {
    const { jar, session, csrf } = await createAccountAndLogin("theme@example.com");
    const ok = await call(
      preferencesPATCH,
      mutableMutation(
        "/api/v1/me/preferences",
        { session, csrf },
        { body: { themePreference: "dark" } },
      ),
    );
    expect(ok.status).toBe(200);
    expect((ok.body as { data: { themePreference: string } }).data.themePreference).toBe("dark");
    expect((await db().user.findFirstOrThrow()).themePreference).toBe("dark");

    const bad = await call(
      preferencesPATCH,
      mutableMutation(
        "/api/v1/me/preferences",
        { session, csrf },
        { body: { themePreference: "blue" } },
      ),
    );
    expect(bad.status).toBe(400);
    expect(
      (bad.body as { error: { code: string; details: Array<{ path: string }> } }).error.details[0]!
        .path,
    ).toBe("themePreference");
    const unauth = await call(
      preferencesPATCH,
      makeRequest("/api/v1/me/preferences", {
        method: "PATCH",
        body: { themePreference: "light" },
      }),
    );
    expect(unauth.status).toBe(401);
    void jar;
  });

  it("accepts opaque CSRF without Origin for non-browser clients but rejects a wrong Origin", async () => {
    const { jar, session, csrf } = await createAccountAndLogin("cli@example.com");
    const noOrigin = await call(
      mePATCH,
      makeRequest("/api/v1/me", {
        method: "PATCH",
        body: { displayName: "CLI User" },
        cookies: jar,
        csrf,
        origin: null,
      }),
    );
    expect(noOrigin.status).toBe(200);
    const wrongOrigin = await call(
      mePATCH,
      makeRequest("/api/v1/me", {
        method: "PATCH",
        body: { displayName: "Evil" },
        cookies: jar,
        csrf,
        origin: "http://localhost:3001",
      }),
    );
    expect(wrongOrigin.status).toBe(403);
    expect((wrongOrigin.body as { error: { code: string } }).error.code).toBe("origin_not_allowed");
    void session;
  });
});

describe("PATCH /api/v1/me/password", () => {
  it("rejects a wrong current password and keeps sessions unchanged", async () => {
    const { session, csrf } = await createAccountAndLogin("wrong-current@example.com");
    const before = await db().session.findFirstOrThrow();
    const beforeUser = await db().user.findFirstOrThrow();
    const result = await call(
      passwordPATCH,
      mutableMutation(
        "/api/v1/me/password",
        { session, csrf },
        {
          body: { currentPassword: "definitely not the password", newPassword: NEW_PASSWORD },
        },
      ),
    );
    expect(result.status).toBe(400);
    expect((result.body as { error: { code: string } }).error.code).toBe(
      "invalid_current_password",
    );
    expect(result.setCookieHeaders).toHaveLength(0);
    const after = await db().session.findFirstOrThrow();
    expect(after.tokenHash).toBe(before.tokenHash);
    expect(after.revokedAt).toBeNull();
    expect((await db().user.findFirstOrThrow()).passwordHash).toBe(beforeUser.passwordHash);
    expect(
      (
        await call(
          sessionGET,
          makeRequest("/api/v1/auth/session", {
            cookies: { [SESSION_COOKIE_NAME]: session, [CSRF_COOKIE_NAME]: csrf },
          }),
        )
      ).status,
    ).toBe(200);
  });

  it("validates the new password and requires CSRF", async () => {
    const { jar, session, csrf } = await createAccountAndLogin("validate-pw@example.com");
    const invalid = await call(
      passwordPATCH,
      mutableMutation(
        "/api/v1/me/password",
        { session, csrf },
        {
          body: { currentPassword: TEST_PASSWORD, newPassword: "short" },
        },
      ),
    );
    expect(invalid.status).toBe(400);
    expect(
      (
        invalid.body as { error: { code: string; details: Array<{ path: string }> } }
      ).error.details.some((detail) => detail.path === "newPassword"),
    ).toBe(true);
    const noCsrf = await call(
      passwordPATCH,
      makeRequest("/api/v1/me/password", {
        method: "PATCH",
        body: { currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD },
        cookies: jar,
      }),
    );
    expect(noCsrf.status).toBe(403);
    expect((noCsrf.body as { error: { code: string } }).error.code).toBe("csrf_invalid");
  });

  it("rotates the current session in place, revokes other sessions, and updates the password atomically", async () => {
    const email = "rotate@example.com";
    const first = await createAccountAndLogin(email);
    const secondLogin = await loginViaApi(email);
    expect(secondLogin.status).toBe(200);
    const second = authCookies(secondLogin.cookies);

    const beforeRows = await db().session.findMany({ orderBy: { createdAt: "asc" } });
    expect(beforeRows).toHaveLength(2);
    const firstRow = beforeRows.find((row) => row.tokenHash === sha256(first.session))!;
    const secondRow = beforeRows.find((row) => row.tokenHash === sha256(second.session))!;

    // Small delay so any accidental sliding renewal would be observable.
    await new Promise((resolve) => setTimeout(resolve, 25));

    const changed = await call(
      passwordPATCH,
      mutableMutation("/api/v1/me/password", first, {
        body: { currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD },
      }),
    );
    expect(changed.status).toBe(200);
    const changedBody = changed.body as {
      data: { user: { email: string }; session: { expiresAt: string; createdAt: string } };
    };
    expect(Object.keys(changed.body)).toEqual(["data"]);
    expect(changedBody.data.session).toEqual({
      expiresAt: firstRow.expiresAt.toISOString(),
      createdAt: firstRow.createdAt.toISOString(),
    });
    // Exactly the remaining lifetime (to the second) is carried by the rotated cookies.
    const expectedRemaining = Math.max(
      1,
      Math.floor((firstRow.expiresAt.getTime() - Date.now()) / 1000),
    );
    const rotated = authCookies(changed.cookies);
    expect(rotated.session).not.toBe(first.session);
    expect(rotated.csrf).not.toBe(first.csrf);
    const sessionHeader = cookieHeader(changed.setCookieHeaders, SESSION_COOKIE_NAME);
    expect(sessionHeader).toMatch(/;\s*HttpOnly(?:;|$)/i);
    const maxAge = Number(/Max-Age=(\d+)/i.exec(sessionHeader)?.[1]);
    expect(maxAge).toBeGreaterThan(expectedRemaining - 10);
    expect(maxAge).toBeLessThanOrEqual(expectedRemaining + 2);

    const afterRows = await db().session.findMany();
    const rotatedRow = afterRows.find((row) => row.id === firstRow.id)!;
    const revokedRow = afterRows.find((row) => row.id === secondRow.id)!;
    expect(rotatedRow.tokenHash).toBe(sha256(rotated.session));
    expect(rotatedRow.expiresAt.getTime()).toBe(firstRow.expiresAt.getTime());
    expect(rotatedRow.createdAt.getTime()).toBe(firstRow.createdAt.getTime());
    expect(rotatedRow.revokedAt).toBeNull();
    expect(revokedRow.revokedAt).not.toBeNull();
    expect(afterRows).toHaveLength(2);

    // Old tokens and the other session are dead; the rotated cookie works.
    const oldCookie = { [SESSION_COOKIE_NAME]: first.session };
    const otherCookie = { [SESSION_COOKIE_NAME]: second.session };
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: oldCookie }))).status,
    ).toBe(401);
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: otherCookie })))
        .status,
    ).toBe(401);
    expect(
      (await call(sessionGET, makeRequest("/api/v1/auth/session", { cookies: rotated.jar })))
        .status,
    ).toBe(200);

    // Old CSRF is rejected with the new session; the new CSRF works.
    const staleCsrf = await call(
      mePATCH,
      mutableMutation(
        "/api/v1/me",
        { session: rotated.session, csrf: first.csrf },
        { body: { displayName: "Nope" } },
      ),
    );
    expect(staleCsrf.status).toBe(403);
    const freshCsrf = await call(
      mePATCH,
      mutableMutation("/api/v1/me", rotated, { body: { displayName: "Rotated User" } }),
    );
    expect(freshCsrf.status).toBe(200);

    // Password actually changed: old fails, new succeeds.
    expect((await loginViaApi(email, TEST_PASSWORD)).status).toBe(401);
    const relogin = await loginViaApi(email, NEW_PASSWORD);
    expect(relogin.status).toBe(200);
    expect((await loginViaApi(email.toUpperCase(), NEW_PASSWORD)).status).toBe(200);
  });

  it("rate limits password-change attempts per user", async () => {
    const { session, csrf } = await createAccountAndLogin("pw-limit@example.com");
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const wrong = await call(
        passwordPATCH,
        mutableMutation(
          "/api/v1/me/password",
          { session, csrf },
          {
            body: { currentPassword: "wrong current password", newPassword: NEW_PASSWORD },
          },
        ),
      );
      expect(wrong.status).toBe(400);
    }
    const blocked = await call(
      passwordPATCH,
      mutableMutation(
        "/api/v1/me/password",
        { session, csrf },
        {
          body: { currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD },
        },
      ),
    );
    expect(blocked.status).toBe(429);
    expect((blocked.body as { error: { code: string } }).error.code).toBe("rate_limited");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await loginViaApi("pw-limit@example.com", TEST_PASSWORD)).status).toBe(200);
  });
});

describe("CSRF key rotation and fail-closed configuration", () => {
  it("accepts previous-key CSRF tokens during rotation only while the previous key is configured", async () => {
    const { jar, csrf } = await createAccountAndLogin("rotate-key@example.com");
    const originalCurrentId = process.env.CSRF_KEY_CURRENT_ID!;
    const originalCurrent = process.env.CSRF_KEY_CURRENT!;
    const newKey = Buffer.from("a-new-rotation-signing-key-32byte", "utf8")
      .subarray(0, 32)
      .toString("base64");

    await withEnv(
      {
        CSRF_KEY_CURRENT_ID: "rotated-current",
        CSRF_KEY_CURRENT: newKey,
        CSRF_KEY_PREVIOUS_ID: originalCurrentId,
        CSRF_KEY_PREVIOUS: originalCurrent,
      },
      async () => {
        const ok = await call(
          mePATCH,
          makeRequest("/api/v1/me", {
            method: "PATCH",
            body: { displayName: "During Rotation" },
            cookies: jar,
            csrf,
          }),
        );
        expect(ok.status).toBe(200);
      },
    );

    // Once the previous key is removed, tokens minted under it are rejected.
    await withEnv(
      {
        CSRF_KEY_CURRENT_ID: "rotated-current",
        CSRF_KEY_CURRENT: newKey,
        CSRF_KEY_PREVIOUS_ID: undefined,
        CSRF_KEY_PREVIOUS: undefined,
      },
      async () => {
        const rejected = await call(
          mePATCH,
          makeRequest("/api/v1/me", {
            method: "PATCH",
            body: { displayName: "Stale Rotation" },
            cookies: jar,
            csrf,
          }),
        );
        expect(rejected.status).toBe(403);
        expect((rejected.body as { error: { code: string } }).error.code).toBe("csrf_invalid");
        expect((await db().user.findFirstOrThrow()).displayName).toBe("During Rotation");
      },
    );
  });

  it("fails closed with 503 when server CSRF keys are missing or malformed", async () => {
    const spy = spyOnConsoleErrors();
    const { jar, csrf } = await createAccountAndLogin("csrf-config@example.com");
    await withEnv({ CSRF_KEY_CURRENT: undefined }, async () => {
      const result = await call(
        mePATCH,
        makeRequest("/api/v1/me", {
          method: "PATCH",
          body: { displayName: "Blocked" },
          cookies: jar,
          csrf,
        }),
      );
      expect(result.status).toBe(503);
      expect(result.body).toEqual({
        error: { code: "service_unavailable", message: "Service temporarily unavailable." },
      });
    });
    await withEnv({ CSRF_KEY_CURRENT: "short" }, async () => {
      const result = await call(
        logoutPOST,
        makeRequest("/api/v1/auth/logout", { method: "POST", cookies: jar, csrf }),
      );
      expect(result.status).toBe(503);
    });
    // A fresh login cannot mint CSRF tokens while misconfigured either.
    await withEnv({ CSRF_KEY_CURRENT_ID: undefined }, async () => {
      const result = await loginViaApi("csrf-config@example.com");
      expect(result.status).toBe(503);
      expect(result.setCookieHeaders).toHaveLength(0);
    });
    expect(spy).toHaveBeenCalled();
    expect((await db().user.findFirstOrThrow()).displayName).toBe("Test User");
    const ring = loadCsrfKeyRing();
    expect(ring.current.kid).toBe("test-current");
    void CSRF_HEADER_NAME;
  });
});
