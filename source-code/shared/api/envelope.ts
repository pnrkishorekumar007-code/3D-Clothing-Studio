import type { ErrorCode } from "./errors";

export type ApiSuccess<T> = { data: T };

export type ApiErrorDetail = {
  path?: string;
  message: string;
};

export type ApiErrorBody = {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
};

export type CursorPage<T> = {
  data: T[];
  nextCursor: string | null;
};

export type SafeUser = {
  id: string;
  email: string;
  displayName: string;
  role: "user" | "admin";
  themePreference: "light" | "dark" | null;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SessionSummary = {
  expiresAt: string;
  createdAt: string;
};

export type AuthenticatedSession = {
  user: SafeUser;
  session: SessionSummary;
};
