export type StorageBucket = "public" | "private";

export type PresignPutInput = {
  bucket: StorageBucket;
  key: string;
  contentType: string;
  contentLength?: number;
  expiresInSeconds: number;
};

export type PresignGetInput = {
  bucket: StorageBucket;
  key: string;
  expiresInSeconds: number;
  downloadFilename?: string;
};

export type HeadObjectResult = {
  exists: boolean;
  sizeBytes?: number;
  contentType?: string;
};

export type PutObjectInput = {
  bucket: StorageBucket;
  key: string;
  body: Uint8Array;
  contentType: string;
  cacheControl?: string;
};

/**
 * The only storage surface the rest of the server may use. S3 SDK calls live exclusively in
 * r2Adapter.ts. Public bucket: published runtime catalogue files only (`garments/...`).
 * Private bucket: user uploads, exports and thumbnails (`users/...`), never public URLs.
 */
export interface StorageAdapter {
  readonly adapterName: string;
  presignPut(input: PresignPutInput): Promise<string>;
  presignGet(input: PresignGetInput): Promise<string>;
  headObject(bucket: StorageBucket, key: string): Promise<HeadObjectResult>;
  putObject(input: PutObjectInput): Promise<void>;
  deleteObject(bucket: StorageBucket, key: string): Promise<void>;
  /** Public catalogue URL only; never valid for private-bucket keys. */
  publicUrl(key: string): string;
}

const SEGMENT_PATTERN = /^[A-Za-z0-9._-]+$/u;
const PUBLIC_PREFIX = "garments/";
const PRIVATE_PREFIX = "users/";
const PUBLIC_FORBIDDEN_EXTENSION = /\.(?:blend\d*|zip|7z|rar|tar|gz|tgz)$/iu;

export function assertValidStorageKey(key: string): void {
  if (typeof key !== "string" || key.length === 0 || key.length > 512) {
    throw new Error("Invalid storage key.");
  }
  if (key.startsWith("/") || key.endsWith("/") || key.includes("//") || key.includes("\\")) {
    throw new Error("Invalid storage key.");
  }
  const segments = key.split("/");
  if (
    segments.some(
      (segment) => segment === "." || segment === ".." || !SEGMENT_PATTERN.test(segment),
    )
  ) {
    throw new Error("Invalid storage key.");
  }
}

export function assertValidBucketKey(bucket: StorageBucket, key: string): void {
  assertValidStorageKey(key);
  if (bucket === "public") {
    if (!key.startsWith(PUBLIC_PREFIX)) {
      throw new Error("Public catalogue keys must live under garments/.");
    }
    if (PUBLIC_FORBIDDEN_EXTENSION.test(key)) {
      throw new Error(
        "Source archives and .blend files must never be stored in the public catalogue bucket.",
      );
    }
    return;
  }
  if (!key.startsWith(PRIVATE_PREFIX)) {
    throw new Error("Private user-bucket keys must live under users/.");
  }
}

/** Keeps an uploaded filename safe as a single key segment (no path separators or control chars). */
export function sanitizeStorageFilename(filename: string, fallback = "file"): string {
  const base = filename.replace(/\\/gu, "/").split("/").pop() ?? "";
  const cleaned = base
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9._-]+/gu, "_")
    .replace(/^\.+/u, "")
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : fallback;
}

/** P2 private key layout: users/{userId}/assets/{assetId}/{safeFilename}. */
export function userAssetStorageKey(userId: string, assetId: string, filename: string): string {
  return `users/${userId}/assets/${assetId}/${sanitizeStorageFilename(filename)}`;
}

/** P2 private key layout: users/{userId}/exports/{projectId}/{exportId}/{safeFilename}. */
export function userExportStorageKey(
  userId: string,
  projectId: string,
  exportId: string,
  filename: string,
): string {
  return `users/${userId}/exports/${projectId}/${exportId}/${sanitizeStorageFilename(filename)}`;
}

/** P2 private key layout: users/{userId}/projects/{projectId}/thumbnail.webp. */
export function projectThumbnailStorageKey(userId: string, projectId: string): string {
  return `users/${userId}/projects/${projectId}/thumbnail.webp`;
}

/** P2 public catalogue key layout: garments/{modelSlug}/{version}/... */
export function catalogueStorageKey(
  modelSlug: string,
  version: string,
  relativePath: string,
): string {
  return `garments/${modelSlug}/${version}/${relativePath}`;
}
