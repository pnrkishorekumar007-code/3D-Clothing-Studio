import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, verifyPasswordOrDummy } from "@/server/auth/password";
import {
  changePasswordInputSchema,
  loginInputSchema,
  registerInputSchema,
} from "@/shared/schemas/auth";

const VALID_PASSWORD = "correct horse battery staple";

describe("auth Zod schemas", () => {
  it("normalises email and trims display name", () => {
    const parsed = registerInputSchema.parse({
      displayName: "  Ada Lovelace  ",
      email: "  Ada@Example.COM ",
      password: VALID_PASSWORD,
    });
    expect(parsed.email).toBe("ada@example.com");
    expect(parsed.displayName).toBe("Ada Lovelace");
  });

  it("enforces password length and bcrypt 72-byte limit without composition rules", () => {
    expect(
      registerInputSchema.safeParse({ displayName: "A", email: "a@b.co", password: "short" })
        .success,
    ).toBe(false);
    expect(
      registerInputSchema.safeParse({ displayName: "A", email: "a@b.co", password: "a".repeat(72) })
        .success,
    ).toBe(true);
    expect(
      registerInputSchema.safeParse({ displayName: "A", email: "a@b.co", password: "a".repeat(73) })
        .success,
    ).toBe(false);
    expect(
      registerInputSchema.safeParse({ displayName: "A", email: "a@b.co", password: "é".repeat(37) })
        .success,
    ).toBe(false);
    expect(
      registerInputSchema.safeParse({
        displayName: "A",
        email: "a@b.co",
        password: `${"a".repeat(11)}`,
      }).success,
    ).toBe(false);
  });

  it("rejects malformed emails, blank display names, and login payloads with missing password", () => {
    expect(
      registerInputSchema.safeParse({
        displayName: "A",
        email: "not-an-email",
        password: VALID_PASSWORD,
      }).success,
    ).toBe(false);
    expect(
      registerInputSchema.safeParse({
        displayName: "   ",
        email: "a@b.co",
        password: VALID_PASSWORD,
      }).success,
    ).toBe(false);
    expect(loginInputSchema.safeParse({ email: "a@b.co" }).success).toBe(false);
    expect(loginInputSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(
      changePasswordInputSchema.safeParse({ currentPassword: "x", newPassword: VALID_PASSWORD })
        .success,
    ).toBe(true);
  });
});

describe("bcrypt password hashing fallback", () => {
  it("hashes with bcrypt cost from env and verifies only the right password", async () => {
    const hash = await hashPassword(VALID_PASSWORD);
    expect(hash).toMatch(/^\$2[aby]\$10\$/);
    expect(hash).not.toContain(VALID_PASSWORD);
    expect(await verifyPassword(VALID_PASSWORD, hash)).toBe(true);
    expect(await verifyPassword("wrong password value", hash)).toBe(false);
  });

  it("rejects passwords over the bcrypt 72-byte limit even if a hash were crafted", async () => {
    const hash = await hashPassword(VALID_PASSWORD);
    expect(await verifyPassword(`${"x".repeat(60)}${"y".repeat(20)}`, hash)).toBe(false);
  });

  it("returns false for malformed stored hashes instead of throwing", async () => {
    expect(await verifyPassword(VALID_PASSWORD, "not-a-bcrypt-hash")).toBe(false);
  });

  it("performs a dummy comparison for unknown accounts and returns false", async () => {
    expect(await verifyPasswordOrDummy("any password here", null)).toBe(false);
  });
});
