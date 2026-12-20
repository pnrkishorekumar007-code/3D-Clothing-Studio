import { getStorageEnv } from "@/server/env";
import { createR2StorageAdapter } from "./r2Adapter";
import type { StorageAdapter } from "./storageAdapter";

/** Storage config is validated lazily so builds and auth-only paths need no R2 secrets. */
export function getStorageAdapter(
  source: Record<string, string | undefined> = process.env,
): StorageAdapter {
  return createR2StorageAdapter(getStorageEnv(source));
}
