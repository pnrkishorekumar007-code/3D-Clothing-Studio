import type { NextRequest } from "next/server";
import type { User } from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";
import { ApiError } from "@/server/http/api";
import { ERROR_CODES } from "@/shared/api/errors";
import type { SafeUser, SessionSummary } from "@/shared/api/envelope";
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from "@/shared/constants/limits";
import { generateSessionToken, hashSessionToken, isValidSessionToken } from "./tokens";

export type ActiveSession = {
  id: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
};

export type AuthenticatedSession = {
  user: SafeUser;
  session: ActiveSession;
};

export type SessionMaterial = {
  token: string;
  tokenHash: string;
  expiresAt: Date;
};

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    themePreference: user.themePreference,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function toSessionSummary(session: { expiresAt: Date; createdAt: Date }): SessionSummary {
  return {
    expiresAt: session.expiresAt.toISOString(),
    createdAt: session.createdAt.toISOString(),
  };
}

export function remainingSessionSeconds(expiresAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
}

/** A fresh 256-bit opaque token with a fixed seven-day absolute expiry from `now`. */
export function generateSessionMaterial(now: Date = new Date()): SessionMaterial {
  const token = generateSessionToken();
  return {
    token,
    tokenHash: hashSessionToken(token),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
  };
}

/**
 * Resolves the session cookie to an active session. Missing/malformed tokens are rejected
 * without a DB query; expired, revoked and deleted-user sessions are rejected. Expiry is
 * never extended here (no sliding renewal), and rows are never auto-deleted.
 */
export async function getSessionFromRequest(
  request: NextRequest,
  now: Date = new Date(),
): Promise<AuthenticatedSession | null> {
  const rawToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!isValidSessionToken(rawToken)) {
    return null;
  }

  const tokenHash = hashSessionToken(rawToken);
  const row = await getPrisma().session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });
  if (!row || row.revokedAt !== null) {
    return null;
  }
  if (row.expiresAt.getTime() <= now.getTime()) {
    return null;
  }
  if (row.user.deletedAt !== null) {
    return null;
  }

  return {
    user: toSafeUser(row.user),
    session: {
      id: row.id,
      tokenHash: row.tokenHash,
      expiresAt: row.expiresAt,
      createdAt: row.createdAt,
    },
  };
}

export async function requireUser(
  request: NextRequest,
  now: Date = new Date(),
): Promise<AuthenticatedSession> {
  const auth = await getSessionFromRequest(request, now);
  if (!auth) {
    throw new ApiError(401, ERROR_CODES.UNAUTHENTICATED, "Authentication required.");
  }
  return auth;
}

export async function revokeSessionById(sessionId: string, now: Date = new Date()): Promise<void> {
  await getPrisma().session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: now, updatedAt: now },
  });
}
