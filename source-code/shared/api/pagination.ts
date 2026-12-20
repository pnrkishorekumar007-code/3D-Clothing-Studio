import { z } from "zod";

const CURSOR_VERSION = 1;
const MAX_CURSOR_LENGTH = 1024;
const cursorPayloadSchema = z
  .object({
    v: z.literal(CURSOR_VERSION),
    k: z.string().min(1).max(512),
  })
  .strict();

export class InvalidCursorError extends Error {
  constructor() {
    super("Invalid pagination cursor.");
    this.name = "InvalidCursorError";
  }
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function base64UrlToBytes(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) {
    throw new InvalidCursorError();
  }
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/**
 * Opaque pagination cursor: clients must treat it as an unreadable token.
 * The key should be a stable, unique sort key (for example "<timestamp>|<uuid>").
 */
export function encodeCursor(key: string): string {
  const parsedKey = z.string().min(1).max(512).parse(key);
  const payload = cursorPayloadSchema.parse({ v: CURSOR_VERSION, k: parsedKey });
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
}

export function decodeCursor(cursor: string): string {
  if (typeof cursor !== "string" || cursor.length === 0 || cursor.length > MAX_CURSOR_LENGTH) {
    throw new InvalidCursorError();
  }
  try {
    const bytes = base64UrlToBytes(cursor);
    const payload: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    const parsed = cursorPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      throw new InvalidCursorError();
    }
    return parsed.data.k;
  } catch (error) {
    if (error instanceof InvalidCursorError) {
      throw error;
    }
    throw new InvalidCursorError();
  }
}

export const cursorQuerySchema = z.object({
  cursor: z.string().min(1).max(MAX_CURSOR_LENGTH).optional(),
});
