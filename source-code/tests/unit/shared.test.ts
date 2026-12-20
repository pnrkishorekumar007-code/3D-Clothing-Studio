import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashSessionToken, generateSessionToken, isValidSessionToken } from "@/server/auth/tokens";
import { generateSessionMaterial } from "@/server/auth/session";
import { EnvValidationError, getServerEnv, getStorageEnv } from "@/server/env";
import {
  InvalidCursorError,
  cursorQuerySchema,
  decodeCursor,
  encodeCursor,
} from "@/shared/api/pagination";
import {
  designStateSchema,
  parseDesignState,
  UnsupportedDesignSchemaVersionError,
} from "@/shared/schemas/designState";
import { garmentManifestSchema } from "@/shared/schemas/manifest";
import {
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  SESSION_TTL_SECONDS,
} from "@/shared/constants/limits";

describe("session tokens", () => {
  it("generates 256-bit base64url tokens, hashes to lowercase SHA-256 hex, and never stores raw bytes", () => {
    const token = generateSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(isValidSessionToken(token)).toBe(true);
    expect(isValidSessionToken(`${token}x`)).toBe(false);
    expect(isValidSessionToken("")).toBe(false);
    expect(isValidSessionToken(null)).toBe(false);
    const hash = hashSessionToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(hashSessionToken(token)).toBe(hash);
    expect(generateSessionToken()).not.toBe(token);
  });

  it("builds session material with a fixed seven-day expiry", () => {
    const now = new Date("2026-12-20T10:00:00.000Z");
    const material = generateSessionMaterial(now);
    expect(material.expiresAt.getTime() - now.getTime()).toBe(SESSION_TTL_MS);
    expect(SESSION_TTL_SECONDS).toBe(7 * 24 * 60 * 60);
    expect(SESSION_COOKIE_NAME).toBe("clothing_session");
    expect(material.tokenHash).toBe(hashSessionToken(material.token));
  });
});

describe("opaque cursor pagination", () => {
  it("round-trips a stable sort key as an opaque token", () => {
    const key = `2026-12-20T10:00:00.000Z|${randomUUID()}`;
    const encoded = encodeCursor(key);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/u);
    expect(encoded).not.toContain("|");
    expect(encoded).not.toContain(key.split("|")[1]!);
    expect(decodeCursor(encoded)).toBe(key);
  });

  it("rejects malformed, truncated, and non-base64url cursors", () => {
    for (const bad of [
      "",
      "!!!",
      Buffer.from("not json").toString("base64url"),
      Buffer.from(JSON.stringify({ a: 1 })).toString("base64url"),
      "a+b/c",
      encodeCursor("x").slice(0, -2),
    ]) {
      expect(() => decodeCursor(bad)).toThrow(InvalidCursorError);
    }
  });

  it("validates query cursor with Zod", () => {
    expect(cursorQuerySchema.parse({})).toEqual({});
    expect(cursorQuerySchema.parse({ cursor: encodeCursor("2026-01-01|abc") }).cursor).toBeTypeOf(
      "string",
    );
    expect(cursorQuerySchema.safeParse({ cursor: "" }).success).toBe(false);
    expect(cursorQuerySchema.safeParse({ cursor: "x".repeat(1025) }).success).toBe(false);
  });
});

describe("server environment validation", () => {
  it("requires database, origin and valid CSRF-friendly config from env", () => {
    expect(() => getServerEnv({} as Record<string, string | undefined>)).toThrow(
      EnvValidationError,
    );
  });

  it("rejects non-postgres DATABASE_URL and origins with paths", () => {
    const base = {
      DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db",
      APP_ORIGIN: "http://localhost:3000",
      NODE_ENV: "test",
    };
    expect(getServerEnv(base as Record<string, string | undefined>).APP_ORIGIN).toBe(
      "http://localhost:3000",
    );
    expect(() =>
      getServerEnv({ ...base, DATABASE_URL: "mysql://x/y" } as Record<string, string | undefined>),
    ).toThrow(EnvValidationError);
    expect(() =>
      getServerEnv({ ...base, APP_ORIGIN: "http://localhost:3000/" } as Record<
        string,
        string | undefined
      >),
    ).toThrow(EnvValidationError);
    expect(() =>
      getServerEnv({ ...base, PASSWORD_BCRYPT_COST: "4" } as Record<string, string | undefined>),
    ).toThrow(EnvValidationError);
    expect(() =>
      getServerEnv({ ...base, RATE_LIMIT_LOGIN_MAX: "0" } as Record<string, string | undefined>),
    ).toThrow(EnvValidationError);
  });

  it("validates separate public and private storage buckets", () => {
    const storageBase = {
      R2_ENDPOINT: "https://acc.r2.cloudflarestorage.com",
      R2_ACCESS_KEY_ID: "id",
      R2_SECRET_ACCESS_KEY: "secret",
      R2_PUBLIC_BUCKET: "public-bucket",
      R2_PRIVATE_BUCKET: "private-bucket",
      R2_PUBLIC_BASE_URL: "https://cdn.example.com",
    };
    expect(getStorageEnv(storageBase as Record<string, string | undefined>).R2_PRIVATE_BUCKET).toBe(
      "private-bucket",
    );
    expect(() =>
      getStorageEnv({ ...storageBase, R2_PRIVATE_BUCKET: "public-bucket" } as Record<
        string,
        string | undefined
      >),
    ).toThrow(EnvValidationError);
    expect(() =>
      getStorageEnv({ ...storageBase, R2_SECRET_ACCESS_KEY: "" } as Record<
        string,
        string | undefined
      >),
    ).toThrow(EnvValidationError);
  });
});

describe("garment manifest schema", () => {
  const baseManifest = {
    schemaVersion: 1,
    panels: [{ key: "front", label: "Front", order: 0, widthPx: 1024, heightPx: 1024 }],
    printAreas: [
      {
        key: "front-chest",
        panelKey: "front",
        uvBounds: {
          origin: { x: 0.2, y: 0.2 },
          width: 0.5,
          height: 0.5,
          rotationDeg: 0,
          flipX: false,
          flipY: false,
        },
        printWidthPx: 1024,
        printHeightPx: 1024,
        safeMarginPx: 16,
      },
    ],
    materialSlots: [
      {
        key: "body",
        label: "Body",
        editableColor: true,
        defaultMaterialSlug: "cotton-jersey",
        defaultColorHex: "#ffffff",
      },
    ],
    views: [{ key: "front", label: "Front", camera: { position: [0, 1, 3], target: [0, 1, 0] } }],
    defaults: {
      activePanelKey: "front",
      materialSelections: { body: { materialSlug: "cotton-jersey", colorHex: "#ffffff" } },
    },
    coordinates: { upAxis: "Y", frontAxis: "+Z", unit: "meter" },
  };

  it("accepts a valid manifest and rejects reference/UV errors", () => {
    expect(garmentManifestSchema.safeParse(baseManifest).success).toBe(true);
    expect(
      garmentManifestSchema.safeParse({
        ...baseManifest,
        defaults: { ...baseManifest.defaults, activePanelKey: "back" },
      }).success,
    ).toBe(false);
    expect(
      garmentManifestSchema.safeParse({
        ...baseManifest,
        printAreas: [
          {
            ...baseManifest.printAreas[0],
            uvBounds: {
              origin: { x: 0.8, y: 0.2 },
              width: 0.5,
              height: 0.5,
              rotationDeg: 0,
              flipX: false,
              flipY: false,
            },
          },
        ],
      }).success,
    ).toBe(false);
    expect(garmentManifestSchema.safeParse({ ...baseManifest, schemaVersion: 2 }).success).toBe(
      false,
    );
  });
});

describe("design_state schema", () => {
  const assetId = randomUUID();
  const layerId = randomUUID();

  const validState = {
    activePanelKey: "front",
    materialSelections: { body: { materialId: randomUUID(), colorHex: "#112233" } },
    panels: {
      front: {
        widthPx: 1024,
        heightPx: 1024,
        layers: [
          {
            id: layerId,
            type: "shape",
            name: "Background",
            visible: true,
            locked: false,
            opacity: 0.5,
            x: 0,
            y: 0,
            width: 512,
            height: 512,
            rotation: 0,
            zIndex: 0,
            style: { fillHex: "#000000", strokeHex: null, strokeWidthPx: 0 },
          },
          {
            id: randomUUID(),
            type: "image",
            name: "Logo",
            visible: true,
            locked: false,
            opacity: 1,
            x: 10,
            y: 20,
            width: 200,
            height: 100,
            rotation: 15,
            zIndex: 1,
            assetId,
          },
          {
            id: randomUUID(),
            type: "text",
            name: "Title",
            visible: true,
            locked: false,
            opacity: 1,
            x: 5,
            y: 5,
            width: 300,
            height: 80,
            rotation: 0,
            zIndex: 2,
            text: "Hello",
            style: {
              fontFamily: "Inter",
              fontSizePx: 48,
              colorHex: "#ffffff",
              fontWeight: 700,
              italic: false,
              align: "center",
              lineHeight: 1.2,
            },
          },
        ],
      },
    },
  };

  it("parses a valid design state with all layer types and optional fields", () => {
    const parsed = parseDesignState(validState);
    expect(parsed.panels.front?.layers).toHaveLength(3);
    expect(
      parseDesignState({
        ...validState,
        notes: "Project note",
        camera: { position: [0, 1, 3], target: [0, 1, 0] },
      }).notes,
    ).toBe("Project note");
  });

  it("rejects states where activePanelKey is not in panels", () => {
    expect(designStateSchema.safeParse({ ...validState, activePanelKey: "back" }).success).toBe(
      false,
    );
  });

  it("rejects duplicate layer ids, invalid layer types, and missing type-specific fields", () => {
    const layers = validState.panels.front!.layers;
    expect(
      designStateSchema.safeParse({
        ...validState,
        panels: { front: { ...validState.panels.front!, layers: [layers[0], { ...layers[0] }] } },
      }).success,
    ).toBe(false);
    expect(
      designStateSchema.safeParse({
        ...validState,
        panels: {
          front: { ...validState.panels.front!, layers: [{ ...layers[0], type: "video" }] },
        },
      }).success,
    ).toBe(false);
    expect(
      designStateSchema.safeParse({
        ...validState,
        panels: {
          front: { ...validState.panels.front!, layers: [{ ...layers[1], assetId: undefined }] },
        },
      }).success,
    ).toBe(false);
    expect(designStateSchema.safeParse({ ...validState, panels: {} }).success).toBe(false);
  });

  it("refuses unknown schema versions instead of guessing a migration", () => {
    expect(() => parseDesignState(validState, { schemaVersion: 2 })).toThrow(
      UnsupportedDesignSchemaVersionError,
    );
  });
});
