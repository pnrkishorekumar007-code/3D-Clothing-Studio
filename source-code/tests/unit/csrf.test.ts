import { describe, expect, it } from "vitest";
import {
  CsrfConfigError,
  constantTimeEquals,
  issueCsrfToken,
  loadCsrfKeyRing,
  verifyCsrfToken,
  type CsrfKeyRing,
} from "@/server/auth/csrf";

function key(byte: number) {
  return Buffer.alloc(32, byte);
}

function ring(currentId = "current-1", previous?: { kid: string; byte: number }): CsrfKeyRing {
  return {
    current: { kid: currentId, key: key(1) },
    ...(previous ? { previous: { kid: previous.kid, key: key(previous.byte) } } : {}),
  };
}

const SESSION_HASH = "a".repeat(64);
const OTHER_SESSION_HASH = "b".repeat(64);
const ISSUED_AT = new Date("2026-12-20T00:00:00.000Z");
const EXPIRES_AT = new Date("2026-12-27T00:00:00.000Z");

describe("loadCsrfKeyRing", () => {
  const currentKey = key(1).toString("base64");
  const previousKey = key(2).toString("base64");

  it("loads current without previous", () => {
    const loaded = loadCsrfKeyRing({
      CSRF_KEY_CURRENT_ID: "cur",
      CSRF_KEY_CURRENT: currentKey,
    });
    expect(loaded.current.kid).toBe("cur");
    expect(loaded.current.key.equals(key(1))).toBe(true);
    expect(loaded.previous).toBeUndefined();
  });

  it("loads current and previous for rotation overlap", () => {
    const loaded = loadCsrfKeyRing({
      CSRF_KEY_CURRENT_ID: "cur",
      CSRF_KEY_CURRENT: currentKey,
      CSRF_KEY_PREVIOUS_ID: "prev",
      CSRF_KEY_PREVIOUS: previousKey,
    });
    expect(loaded.previous?.kid).toBe("prev");
    expect(loaded.previous?.key.equals(key(2))).toBe(true);
  });

  it.each([
    ["missing current", {}],
    ["malformed current id", { CSRF_KEY_CURRENT_ID: "bad id!", CSRF_KEY_CURRENT: currentKey }],
    [
      "short current key",
      { CSRF_KEY_CURRENT_ID: "cur", CSRF_KEY_CURRENT: key(1).subarray(0, 16).toString("base64") },
    ],
    ["non-base64 current key", { CSRF_KEY_CURRENT_ID: "cur", CSRF_KEY_CURRENT: "not-base64!!" }],
    [
      "previous id without previous key",
      { CSRF_KEY_CURRENT_ID: "cur", CSRF_KEY_CURRENT: currentKey, CSRF_KEY_PREVIOUS_ID: "prev" },
    ],
    [
      "previous key without previous id",
      { CSRF_KEY_CURRENT_ID: "cur", CSRF_KEY_CURRENT: currentKey, CSRF_KEY_PREVIOUS: previousKey },
    ],
    [
      "malformed previous key",
      {
        CSRF_KEY_CURRENT_ID: "cur",
        CSRF_KEY_CURRENT: currentKey,
        CSRF_KEY_PREVIOUS_ID: "prev",
        CSRF_KEY_PREVIOUS: "short",
      },
    ],
    [
      "duplicate key ids",
      {
        CSRF_KEY_CURRENT_ID: "same",
        CSRF_KEY_CURRENT: currentKey,
        CSRF_KEY_PREVIOUS_ID: "same",
        CSRF_KEY_PREVIOUS: previousKey,
      },
    ],
  ])("fails closed on %s", (_label, env) => {
    expect(() => loadCsrfKeyRing(env as Record<string, string | undefined>)).toThrow(
      CsrfConfigError,
    );
  });
});

describe("CSRF signed double-submit token", () => {
  it("issues and verifies a token bound to the session", () => {
    const token = issueCsrfToken({
      sessionTokenHash: SESSION_HASH,
      expiresAt: EXPIRES_AT,
      keyRing: ring(),
      now: ISSUED_AT,
    });
    expect(token).not.toContain(SESSION_HASH);
    expect(token.split(".")).toHaveLength(2);
    expect(
      verifyCsrfToken({ token, sessionTokenHash: SESSION_HASH, keyRing: ring(), now: ISSUED_AT }),
    ).toEqual({ valid: true });
  });

  it("rejects a token presented with another session", () => {
    const token = issueCsrfToken({
      sessionTokenHash: SESSION_HASH,
      expiresAt: EXPIRES_AT,
      keyRing: ring(),
      now: ISSUED_AT,
    });
    expect(
      verifyCsrfToken({
        token,
        sessionTokenHash: OTHER_SESSION_HASH,
        keyRing: ring(),
        now: ISSUED_AT,
      }),
    ).toEqual({ valid: false, reason: "session_mismatch" });
  });

  it("rejects tampered payload and tampered signature", () => {
    const token = issueCsrfToken({
      sessionTokenHash: SESSION_HASH,
      expiresAt: EXPIRES_AT,
      keyRing: ring(),
      now: ISSUED_AT,
    });
    const [payloadPart, signaturePart] = token.split(".") as [string, string];
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as Record<
      string,
      unknown
    >;
    const tamperedPayload = Buffer.from(
      JSON.stringify({ ...payload, exp: (payload.exp as number) + 999 }),
    ).toString("base64url");
    expect(
      verifyCsrfToken({
        token: `${tamperedPayload}.${signaturePart}`,
        sessionTokenHash: SESSION_HASH,
        keyRing: ring(),
        now: ISSUED_AT,
      }),
    ).toEqual({ valid: false, reason: "bad_signature" });

    const tamperedSignature = `${signaturePart.slice(0, -1)}${signaturePart.endsWith("A") ? "B" : "A"}`;
    expect(
      verifyCsrfToken({
        token: `${payloadPart}.${tamperedSignature}`,
        sessionTokenHash: SESSION_HASH,
        keyRing: ring(),
        now: ISSUED_AT,
      }),
    ).toEqual({ valid: false, reason: "bad_signature" });
  });

  it("rejects malformed tokens", () => {
    for (const token of [
      "",
      "one-part",
      `${"a".repeat(10)}.${"b".repeat(10)}.extra`,
      "!!!.???",
      null,
      undefined,
    ]) {
      expect(
        verifyCsrfToken({ token, sessionTokenHash: SESSION_HASH, keyRing: ring(), now: ISSUED_AT })
          .valid,
      ).toBe(false);
    }
  });

  it("rejects expired tokens at the exact expiry second", () => {
    const token = issueCsrfToken({
      sessionTokenHash: SESSION_HASH,
      expiresAt: EXPIRES_AT,
      keyRing: ring(),
      now: ISSUED_AT,
    });
    expect(
      verifyCsrfToken({
        token,
        sessionTokenHash: SESSION_HASH,
        keyRing: ring(),
        now: new Date(EXPIRES_AT.getTime() - 1000),
      }),
    ).toEqual({ valid: true });
    expect(
      verifyCsrfToken({ token, sessionTokenHash: SESSION_HASH, keyRing: ring(), now: EXPIRES_AT }),
    ).toEqual({ valid: false, reason: "expired" });
  });

  it("refuses to issue a token for an already expired session", () => {
    expect(() =>
      issueCsrfToken({
        sessionTokenHash: SESSION_HASH,
        expiresAt: ISSUED_AT,
        keyRing: ring(),
        now: ISSUED_AT,
      }),
    ).toThrow(CsrfConfigError);
  });

  it("accepts previous-key tokens only while previous is configured, and signs new tokens with current", () => {
    const oldRing = ring("old-key");
    const oldToken = issueCsrfToken({
      sessionTokenHash: SESSION_HASH,
      expiresAt: EXPIRES_AT,
      keyRing: oldRing,
      now: ISSUED_AT,
    });

    const rotated = ring("new-key", { kid: "old-key", byte: 1 });
    expect(
      verifyCsrfToken({
        token: oldToken,
        sessionTokenHash: SESSION_HASH,
        keyRing: rotated,
        now: ISSUED_AT,
      }),
    ).toEqual({ valid: true });

    const newToken = issueCsrfToken({
      sessionTokenHash: SESSION_HASH,
      expiresAt: EXPIRES_AT,
      keyRing: rotated,
      now: ISSUED_AT,
    });
    const newPayload = JSON.parse(
      Buffer.from(newToken.split(".")[0]!, "base64url").toString("utf8"),
    ) as { kid: string };
    expect(newPayload.kid).toBe("new-key");
    expect(
      verifyCsrfToken({
        token: oldToken,
        sessionTokenHash: SESSION_HASH,
        keyRing: rotated,
        now: ISSUED_AT,
      }).valid,
    ).toBe(true);

    const dropped = ring("new-key");
    expect(
      verifyCsrfToken({
        token: oldToken,
        sessionTokenHash: SESSION_HASH,
        keyRing: dropped,
        now: ISSUED_AT,
      }),
    ).toEqual({
      valid: false,
      reason: "unknown_key",
    });
  });

  it("compares strings in constant time with length mismatch handled", () => {
    expect(constantTimeEquals("abc", "abc")).toBe(true);
    expect(constantTimeEquals("abc", "abd")).toBe(false);
    expect(constantTimeEquals("abc", "abcd")).toBe(false);
  });
});
