import { imageSize } from "image-size";
import { getUploadLimits } from "@/server/env";
import { garmentManifestSchema, type GarmentManifest } from "@/shared/schemas/manifest";
import { catalogueStorageKey, type StorageAdapter } from "./storageAdapter";

const MODEL_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/u;
const VERSION_PATTERN = /^v[1-9][0-9]{0,3}$/u;
const TEXTURE_PATH_PATTERN = /^textures\/([A-Za-z0-9][A-Za-z0-9._-]{0,127})$/u;
const REQUIRED_FILES = ["manifest.json", "model.glb", "thumbnail.webp"] as const;
const MAX_MANIFEST_BYTES = 256 * 1024;
const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

const TEXTURE_CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ktx2": "image/ktx2",
};

const EXPECTED_IMAGE_TYPES: Record<string, string> = {
  ".png": "png",
  ".jpg": "jpg",
  ".jpeg": "jpg",
  ".webp": "webp",
  ".ktx2": "ktx2",
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;
const KTX2_SIGNATURE = [
  0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a,
] as const;

export class CatalogueAssetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CatalogueAssetError";
  }
}

export type CatalogueUploadFile = { path: string; data: Uint8Array };

export type PreparedCatalogueUpload = {
  key: string;
  data: Uint8Array;
  contentType: string;
  cacheControl: string;
};

export type PreparedCatalogueBundle = {
  manifest: GarmentManifest;
  uploads: PreparedCatalogueUpload[];
};

function startsWith(data: Uint8Array, expected: readonly number[], offset = 0): boolean {
  if (data.length < offset + expected.length) {
    return false;
  }
  return expected.every((byte, index) => data[offset + index] === byte);
}

function isWebp(data: Uint8Array): boolean {
  return (
    startsWith(data, [0x52, 0x49, 0x46, 0x46]) && startsWith(data, [0x57, 0x45, 0x42, 0x50], 8)
  );
}

function assertGlb(data: Uint8Array): void {
  if (data.byteLength < 12 || !startsWith(data, [0x67, 0x6c, 0x54, 0x46])) {
    throw new CatalogueAssetError("model.glb must be a glTF 2.0 binary (.glb).");
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (view.getUint32(4, true) !== 2) {
    throw new CatalogueAssetError("model.glb must use glTF container version 2.");
  }
}

function assertImageMagic(label: string, extension: string, data: Uint8Array): void {
  const valid =
    extension === ".png"
      ? startsWith(data, PNG_SIGNATURE)
      : extension === ".jpg" || extension === ".jpeg"
        ? startsWith(data, JPEG_SIGNATURE)
        : extension === ".webp"
          ? isWebp(data)
          : extension === ".ktx2"
            ? startsWith(data, KTX2_SIGNATURE)
            : false;
  if (!valid) {
    throw new CatalogueAssetError(`${label} does not match its ${extension} file signature.`);
  }
}

function extensionOf(path: string): string {
  const slash = path.lastIndexOf("/");
  const dot = path.lastIndexOf(".");
  return dot > slash ? path.slice(dot).toLowerCase() : "";
}

/**
 * P8 server-side image checks in order: configured size cap, file signature, then real pixel
 * dimensions parsed from the bytes (never from extension or manifest metadata).
 */
function assertValidCatalogueImage(input: {
  label: string;
  extension: string;
  data: Uint8Array;
  maxBytes: number;
  maxDimensionPx: number;
  sizeLabel?: string;
}): void {
  const { label, extension, data, maxBytes, maxDimensionPx } = input;
  if (data.byteLength > maxBytes) {
    throw new CatalogueAssetError(
      input.sizeLabel ?? `${label} exceeds the configured image size limit.`,
    );
  }
  assertImageMagic(label, extension, data);

  let dimensions: { width: number; height: number; type?: string };
  try {
    dimensions = imageSize(data);
  } catch {
    throw new CatalogueAssetError(`${label} is not a valid ${extension} image.`);
  }
  if (
    dimensions.type !== EXPECTED_IMAGE_TYPES[extension] ||
    !Number.isInteger(dimensions.width) ||
    !Number.isInteger(dimensions.height) ||
    dimensions.width <= 0 ||
    dimensions.height <= 0
  ) {
    throw new CatalogueAssetError(
      `${label} image data is malformed or does not match its file type.`,
    );
  }
  if (dimensions.width > maxDimensionPx || dimensions.height > maxDimensionPx) {
    throw new CatalogueAssetError(
      `${label} dimensions ${dimensions.width}x${dimensions.height} px exceed the configured ${maxDimensionPx}x${maxDimensionPx} px limit.`,
    );
  }
}

/**
 * Validates a complete catalogue bundle for the PUBLIC bucket before anything is uploaded.
 * Only manifest.json, model.glb, thumbnail.webp and textures/* are accepted; .blend and
 * source archives are rejected here and by the storage adapter's public-bucket key checks.
 */
export function prepareCatalogueBundle(input: {
  modelSlug: string;
  version: string;
  files: CatalogueUploadFile[];
  maxImageBytes?: number;
  maxImageDimensionPx?: number;
}): PreparedCatalogueBundle {
  if (!MODEL_SLUG_PATTERN.test(input.modelSlug)) {
    throw new CatalogueAssetError("Invalid model slug; use lowercase letters, digits and hyphens.");
  }
  if (!VERSION_PATTERN.test(input.version)) {
    throw new CatalogueAssetError("Invalid version label; expected v1, v2, ...");
  }
  const uploadLimits = getUploadLimits();
  const maxImageBytes = input.maxImageBytes ?? uploadLimits.UPLOAD_MAX_BYTES;
  const maxImageDimensionPx = input.maxImageDimensionPx ?? uploadLimits.UPLOAD_MAX_DIMENSION_PX;

  const byPath = new Map<string, Uint8Array>();
  for (const file of input.files) {
    const { path } = file;
    if (
      typeof path !== "string" ||
      path.length === 0 ||
      path.length > 200 ||
      path.includes("\\") ||
      path.startsWith("/") ||
      path.includes("//") ||
      !/^[\x20-\x7E]+$/u.test(path)
    ) {
      throw new CatalogueAssetError(`Unsupported catalogue asset path: ${String(path)}`);
    }
    const segments = path.split("/");
    if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) {
      throw new CatalogueAssetError(`Unsupported catalogue asset path: ${path}`);
    }
    if (byPath.has(path)) {
      throw new CatalogueAssetError(`Duplicate catalogue asset path: ${path}`);
    }
    if (!(file.data instanceof Uint8Array) || file.data.byteLength === 0) {
      throw new CatalogueAssetError(`Catalogue asset is empty: ${path}`);
    }
    byPath.set(path, file.data);
  }

  for (const required of REQUIRED_FILES) {
    if (!byPath.has(required)) {
      throw new CatalogueAssetError(`Missing required catalogue asset: ${required}`);
    }
  }

  const unknownPaths = [...byPath.keys()].filter(
    (path) =>
      !(REQUIRED_FILES as readonly string[]).includes(path) && !TEXTURE_PATH_PATTERN.test(path),
  );
  if (unknownPaths.length > 0) {
    throw new CatalogueAssetError(
      `Files not allowed in the public catalogue bundle: ${unknownPaths.sort().join(", ")}`,
    );
  }

  const manifestBytes = byPath.get("manifest.json")!;
  if (manifestBytes.byteLength > MAX_MANIFEST_BYTES) {
    throw new CatalogueAssetError("manifest.json is too large.");
  }
  let manifestJson: unknown;
  try {
    manifestJson = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  } catch {
    throw new CatalogueAssetError("manifest.json must be valid UTF-8 JSON.");
  }
  const parsedManifest = garmentManifestSchema.safeParse(manifestJson);
  if (!parsedManifest.success) {
    const details = parsedManifest.error.issues
      .slice(0, 8)
      .map((issue) => `${issue.path.map(String).join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new CatalogueAssetError(`manifest.json failed Zod validation: ${details}`);
  }

  const modelBytes = byPath.get("model.glb")!;
  assertGlb(modelBytes);

  const thumbnailBytes = byPath.get("thumbnail.webp")!;
  assertValidCatalogueImage({
    label: "thumbnail.webp",
    extension: ".webp",
    data: thumbnailBytes,
    maxBytes: maxImageBytes,
    maxDimensionPx: maxImageDimensionPx,
    sizeLabel: "thumbnail.webp exceeds the configured image size limit.",
  });

  const uploads: PreparedCatalogueUpload[] = [
    {
      key: catalogueStorageKey(input.modelSlug, input.version, "manifest.json"),
      data: new TextEncoder().encode(`${JSON.stringify(parsedManifest.data, null, 2)}\n`),
      contentType: "application/json",
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    },
    {
      key: catalogueStorageKey(input.modelSlug, input.version, "model.glb"),
      data: modelBytes,
      contentType: "model/gltf-binary",
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    },
    {
      key: catalogueStorageKey(input.modelSlug, input.version, "thumbnail.webp"),
      data: thumbnailBytes,
      contentType: "image/webp",
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    },
  ];

  const texturePaths = [...byPath.keys()].filter((path) => TEXTURE_PATH_PATTERN.test(path)).sort();
  for (const path of texturePaths) {
    const extension = extensionOf(path);
    const contentType = TEXTURE_CONTENT_TYPES[extension];
    if (!contentType) {
      throw new CatalogueAssetError(`Unsupported texture file type: ${path}`);
    }
    const data = byPath.get(path)!;
    assertValidCatalogueImage({
      label: path,
      extension,
      data,
      maxBytes: maxImageBytes,
      maxDimensionPx: maxImageDimensionPx,
      sizeLabel: `${path} exceeds the configured image size limit.`,
    });
    uploads.push({
      key: catalogueStorageKey(input.modelSlug, input.version, path),
      data,
      contentType,
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    });
  }

  return { manifest: parsedManifest.data, uploads };
}

export async function putPreparedCatalogueUploads(
  storage: StorageAdapter,
  prepared: PreparedCatalogueBundle,
): Promise<string[]> {
  for (const upload of prepared.uploads) {
    await storage.putObject({
      bucket: "public",
      key: upload.key,
      body: upload.data,
      contentType: upload.contentType,
      cacheControl: upload.cacheControl,
    });
  }
  return prepared.uploads.map((upload) => upload.key);
}

export async function uploadCatalogueBundle(
  storage: StorageAdapter,
  input: {
    modelSlug: string;
    version: string;
    files: CatalogueUploadFile[];
    maxImageBytes?: number;
    maxImageDimensionPx?: number;
  },
): Promise<{ manifest: GarmentManifest; uploadedKeys: string[] }> {
  const prepared = prepareCatalogueBundle(input);
  const uploadedKeys = await putPreparedCatalogueUploads(storage, prepared);
  return { manifest: prepared.manifest, uploadedKeys };
}
