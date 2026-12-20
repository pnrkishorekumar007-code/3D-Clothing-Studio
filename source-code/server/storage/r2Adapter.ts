import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getStorageEnv, type StorageEnv } from "@/server/env";
import { assertValidBucketKey, type StorageAdapter, type StorageBucket } from "./storageAdapter";

function isNotFoundError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const candidate = error as {
    name?: string;
    Code?: string;
    $metadata?: { httpStatusCode?: number };
  };
  return (
    candidate.$metadata?.httpStatusCode === 404 ||
    candidate.name === "NotFound" ||
    candidate.name === "NoSuchKey" ||
    candidate.Code === "NotFound" ||
    candidate.Code === "NoSuchKey"
  );
}

function contentDispositionFor(filename: string): string {
  const asciiFallback =
    filename
      .replace(/[^\x20-\x7E]/gu, "_")
      .replace(/["\\]/gu, "_")
      .slice(0, 150) || "download";
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

/**
 * Cloudflare R2 adapter: one S3-compatible endpoint, two buckets per environment.
 * Credentials stay server-side; presigned URLs are the only capability handed to clients.
 */
export function createR2StorageAdapter(config: StorageEnv, client?: S3Client): StorageAdapter {
  const endpoint = config.R2_ENDPOINT.replace(/\/+$/u, "");
  const publicBaseUrl = config.R2_PUBLIC_BASE_URL.replace(/\/+$/u, "");
  const s3 =
    client ??
    new S3Client({
      region: config.R2_REGION,
      endpoint,
      // Path-style keeps the bucket in the URL path for R2's S3 endpoint and local emulators.
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.R2_ACCESS_KEY_ID,
        secretAccessKey: config.R2_SECRET_ACCESS_KEY,
      },
    });

  const bucketNames: Record<StorageBucket, string> = {
    public: config.R2_PUBLIC_BUCKET,
    private: config.R2_PRIVATE_BUCKET,
  };

  function resolve(bucket: StorageBucket, key: string) {
    assertValidBucketKey(bucket, key);
    return { Bucket: bucketNames[bucket], Key: key };
  }

  return {
    adapterName: "cloudflare-r2",

    async presignPut(input) {
      const target = resolve(input.bucket, input.key);
      const command = new PutObjectCommand({
        ...target,
        ContentType: input.contentType,
        ...(input.contentLength !== undefined ? { ContentLength: input.contentLength } : {}),
      });
      return getSignedUrl(s3, command, { expiresIn: input.expiresInSeconds });
    },

    async presignGet(input) {
      const target = resolve(input.bucket, input.key);
      const command = new GetObjectCommand({
        ...target,
        ...(input.downloadFilename
          ? { ResponseContentDisposition: contentDispositionFor(input.downloadFilename) }
          : {}),
      });
      return getSignedUrl(s3, command, { expiresIn: input.expiresInSeconds });
    },

    async headObject(bucket, key) {
      const target = resolve(bucket, key);
      try {
        const result = await s3.send(new HeadObjectCommand(target));
        return {
          exists: true,
          sizeBytes: Number(result.ContentLength ?? 0),
          contentType: result.ContentType,
        };
      } catch (error) {
        if (isNotFoundError(error)) {
          return { exists: false };
        }
        throw error;
      }
    },

    async putObject(input) {
      const target = resolve(input.bucket, input.key);
      await s3.send(
        new PutObjectCommand({
          ...target,
          Body: input.body,
          ContentType: input.contentType,
          ...(input.cacheControl ? { CacheControl: input.cacheControl } : {}),
        }),
      );
    },

    async deleteObject(bucket, key) {
      const target = resolve(bucket, key);
      await s3.send(new DeleteObjectCommand(target));
    },

    publicUrl(key) {
      assertValidBucketKey("public", key);
      const encodedPath = key.split("/").map(encodeURIComponent).join("/");
      return `${publicBaseUrl}/${encodedPath}`;
    },
  };
}

export function createR2StorageAdapterFromEnv(
  source: Record<string, string | undefined> = process.env,
  client?: S3Client,
): StorageAdapter {
  return createR2StorageAdapter(getStorageEnv(source), client);
}
