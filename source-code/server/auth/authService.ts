import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api";
import { ERROR_CODES } from "@/shared/api/errors";
import type { SafeUser, SessionSummary } from "@/shared/api/envelope";
import { SESSION_TTL_SECONDS } from "@/shared/constants/limits";
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateMeInput,
  UpdatePreferencesInput,
} from "@/shared/schemas/auth";
import { issueCsrfToken, loadCsrfKeyRing } from "./csrf";
import { hashPassword, verifyPassword, verifyPasswordOrDummy } from "./password";
import {
  generateSessionMaterial,
  remainingSessionSeconds,
  revokeSessionById,
  toSafeUser,
  toSessionSummary,
  type ActiveSession,
} from "./session";

/** Identical for newly created and already-registered emails: never reveals account existence. */
export const GENERIC_REGISTRATION_MESSAGE = "Registration received. You can sign in now.";

export type AuthCookies = {
  sessionToken: string;
  csrfToken: string;
  maxAgeSeconds: number;
};

export type AuthResult = {
  user: SafeUser;
  session: SessionSummary;
  cookies: AuthCookies;
};

function isUniqueConstraintViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Separate registration flow (P3): creates the user with a hashed password and never creates
 * a session. Existing emails take the same generic success path, including races on the
 * unique email index. No rate-limit or origin logic here (the route owns those).
 */
export async function registerUser(input: RegisterInput): Promise<{ message: string }> {
  const db = getPrisma();
  const passwordHash = await hashPassword(input.password);

  const existing = await db.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (!existing) {
    try {
      await db.user.create({
        data: {
          email: input.email,
          passwordHash,
          displayName: input.displayName,
        },
      });
    } catch (error) {
      if (!isUniqueConstraintViolation(error)) {
        throw error;
      }
    }
  }

  return { message: GENERIC_REGISTRATION_MESSAGE };
}

export async function loginUser(input: LoginInput, now: Date = new Date()): Promise<AuthResult> {
  const db = getPrisma();
  const keyRing = loadCsrfKeyRing();

  const user = await db.user.findUnique({ where: { email: input.email } });
  const activeUser = user && user.deletedAt === null ? user : null;
  const passwordOk = await verifyPasswordOrDummy(input.password, activeUser?.passwordHash ?? null);
  if (!activeUser || !passwordOk) {
    throw new ApiError(401, ERROR_CODES.INVALID_CREDENTIALS, "Invalid email or password.");
  }

  const material = generateSessionMaterial(now);
  const csrfToken = issueCsrfToken({
    sessionTokenHash: material.tokenHash,
    expiresAt: material.expiresAt,
    keyRing,
    now,
  });

  await db.session.create({
    data: {
      userId: activeUser.id,
      tokenHash: material.tokenHash,
      expiresAt: material.expiresAt,
      createdAt: now,
      updatedAt: now,
    },
  });

  return {
    user: toSafeUser(activeUser),
    session: toSessionSummary({ expiresAt: material.expiresAt, createdAt: now }),
    cookies: {
      sessionToken: material.token,
      csrfToken,
      maxAgeSeconds: SESSION_TTL_SECONDS,
    },
  };
}

export async function logoutSession(sessionId: string, now: Date = new Date()): Promise<void> {
  await revokeSessionById(sessionId, now);
}

export async function updateDisplayName(userId: string, input: UpdateMeInput): Promise<SafeUser> {
  const user = await getPrisma().user.update({
    where: { id: userId, deletedAt: null },
    data: { displayName: input.displayName },
  });
  return toSafeUser(user);
}

export async function updateThemePreference(
  userId: string,
  input: UpdatePreferencesInput,
): Promise<SafeUser> {
  const user = await getPrisma().user.update({
    where: { id: userId, deletedAt: null },
    data: { themePreference: input.themePreference },
  });
  return toSafeUser(user);
}

/**
 * Password change (P3): verifies the current password, updates the hash, revokes every other
 * session and rotates the current session (new token hash, same fixed expiry) in one
 * transaction. The new cookies are computed before commit so no commit happens without
 * usable tokens. If the committed response/cookies never reach the browser, the old token is
 * already invalid and the user must sign in again with the new password; the client must
 * not automatically retry an indeterminate request.
 */
export async function changePassword(
  input: ChangePasswordInput,
  currentSession: ActiveSession,
  userId: string,
  now: Date = new Date(),
): Promise<AuthResult> {
  const db = getPrisma();
  const keyRing = loadCsrfKeyRing();
  const remainingSeconds = remainingSessionSeconds(currentSession.expiresAt, now);
  if (remainingSeconds <= 0) {
    throw new ApiError(401, ERROR_CODES.UNAUTHENTICATED, "Authentication required.");
  }

  const nextMaterial = generateSessionMaterial(now);
  const csrfToken = issueCsrfToken({
    sessionTokenHash: nextMaterial.tokenHash,
    expiresAt: currentSession.expiresAt,
    keyRing,
    now,
  });
  const newPasswordHash = await hashPassword(input.newPassword);

  const updatedUser = await db.$transaction(
    async (tx) => {
      const current = await tx.user.findUnique({ where: { id: userId } });
      if (!current || current.deletedAt !== null) {
        throw new ApiError(401, ERROR_CODES.UNAUTHENTICATED, "Authentication required.");
      }

      const currentMatches = await verifyPassword(input.currentPassword, current.passwordHash);
      if (!currentMatches) {
        throw new ApiError(
          400,
          ERROR_CODES.INVALID_CURRENT_PASSWORD,
          "Current password is incorrect.",
        );
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      });

      await tx.session.updateMany({
        where: { userId, id: { not: currentSession.id }, revokedAt: null },
        data: { revokedAt: now, updatedAt: now },
      });

      // Rotate in place: expires_at and created_at stay untouched (fixed absolute expiry).
      const rotated = await tx.session.updateMany({
        where: {
          id: currentSession.id,
          userId,
          revokedAt: null,
          expiresAt: { gt: now },
        },
        data: { tokenHash: nextMaterial.tokenHash, updatedAt: now },
      });
      if (rotated.count !== 1) {
        throw new ApiError(401, ERROR_CODES.UNAUTHENTICATED, "Authentication required.");
      }

      return updated;
    },
    { timeout: 15_000 },
  );

  return {
    user: toSafeUser(updatedUser),
    session: toSessionSummary({
      expiresAt: currentSession.expiresAt,
      createdAt: currentSession.createdAt,
    }),
    cookies: {
      sessionToken: nextMaterial.token,
      csrfToken,
      maxAgeSeconds: remainingSeconds,
    },
  };
}
