import bcrypt from "bcryptjs";
import { PASSWORD_MAX_UTF8_BYTES } from "@/shared/constants/limits";
import { getServerEnv } from "@/server/env";

/**
 * Phase 3 fallback hashing: Argon2id could not be runtime-verified on Vercel here, so the
 * approved strong-cost bcrypt fallback is used. Upgrade to Argon2id only after verifying it
 * in the target Vercel runtime with measured parameters (P3).
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, getServerEnv().PASSWORD_BCRYPT_COST);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  // bcrypt only reads 72 bytes; longer inputs are rejected by the schema, never truncated.
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_UTF8_BYTES) {
    return false;
  }
  try {
    return await bcrypt.compare(password, passwordHash);
  } catch {
    return false;
  }
}

const dummyHashes = new Map<number, Promise<string>>();

function getDummyHash(cost: number): Promise<string> {
  let hash = dummyHashes.get(cost);
  if (!hash) {
    hash = bcrypt.hash("clothing-studio-dummy-password-for-timing", cost);
    dummyHashes.set(cost, hash);
  }
  return hash;
}

/** Keeps unknown-email logins roughly as expensive as wrong-password logins. */
export async function verifyPasswordOrDummy(
  password: string,
  passwordHash: string | null,
): Promise<boolean> {
  if (!passwordHash) {
    const dummyHash = await getDummyHash(getServerEnv().PASSWORD_BCRYPT_COST);
    if (new TextEncoder().encode(password).length <= PASSWORD_MAX_UTF8_BYTES) {
      await bcrypt.compare(password, dummyHash).catch(() => false);
    }
    return false;
  }
  return verifyPassword(password, passwordHash);
}
