import { describe, expect, it } from "vitest";
import { EnvValidationError } from "@/server/env";
import { createR2StorageAdapter } from "@/server/storage/r2Adapter";
import {
  assertValidBucketKey,
  catalogueStorageKey,
  projectThumbnailStorageKey,
  sanitizeStorageFilename,
  userAssetStorageKey,
  userExportStorageKey,
  type StorageAdapter,
  type StorageBucket,
} from "@/server/storage/storageAdapter";
import {
  CatalogueAssetError,
  prepareCatalogueBundle,
  uploadCatalogueBundle,
  type CatalogueUploadFile,
} from "@/server/storage/catalogueUpload";
import { CLASSIC_TEE_PLACEHOLDER_MANIFEST } from "@/prisma/seed/seedData";

const FAKE_STORAGE_CONFIG = {
  R2_ENDPOINT: "https://account-id.r2.cloudflarestorage.com",
  R2_ACCESS_KEY_ID: "fake-access-key-id",
  R2_SECRET_ACCESS_KEY: "fake-secret-access-key-do-not-leak",
  R2_PUBLIC_BUCKET: "clothing-public",
  R2_PRIVATE_BUCKET: "clothing-private",
  R2_PUBLIC_BASE_URL: "https://cdn.clothing.example",
  R2_REGION: "auto",
};

describe("storage key rules", () => {
  it("keeps public catalogue keys under garments/ and rejects source archives", () => {
    expect(() => assertValidBucketKey("public", "garments/classic-tee/v1/model.glb")).not.toThrow();
    expect(() => assertValidBucketKey("public", "users/u/assets/a/file.png")).toThrow();
    expect(() => assertValidBucketKey("public", "garments/classic-tee/v1/source.blend")).toThrow(
      /never/,
    );
    expect(() => assertValidBucketKey("public", "garments/classic-tee/v1/source.zip")).toThrow();
  });

  it("keeps private keys under users/ and blocks traversal", () => {
    expect(() => assertValidBucketKey("private", "users/u1/assets/a1/logo.png")).not.toThrow();
    expect(() => assertValidBucketKey("private", "garments/classic-tee/v1/model.glb")).toThrow();
    for (const bad of [
      "users/u1/../other/file.png",
      "users//u1/file.png",
      "/users/u1/file.png",
      "users/u1/file.png/",
      "users/u1/a b.png",
    ]) {
      expect(() => assertValidBucketKey("private", bad)).toThrow();
    }
  });

  it("builds approved key layouts and sanitises filenames", () => {
    expect(userAssetStorageKey("u1", "a1", "../../My Logo (final).PNG")).toBe(
      "users/u1/assets/a1/My_Logo_final_.PNG",
    );
    expect(userExportStorageKey("u1", "p1", "e1", "design.spec.pdf")).toBe(
      "users/u1/exports/p1/e1/design.spec.pdf",
    );
    expect(projectThumbnailStorageKey("u1", "p1")).toBe("users/u1/projects/p1/thumbnail.webp");
    expect(catalogueStorageKey("classic-tee", "v1", "textures/base.png")).toBe(
      "garments/classic-tee/v1/textures/base.png",
    );
    expect(sanitizeStorageFilename("...", "file")).toBe("file");
    expect(sanitizeStorageFilename("C:\\tmp\\evil\\name.png")).toBe("name.png");
  });
});

describe("R2 S3-compatible adapter (presigning, no network)", () => {
  const storage = createR2StorageAdapter(FAKE_STORAGE_CONFIG);

  it("presigns private PUT and GET URLs scoped to the private bucket with bounded expiry", async () => {
    const putUrl = await storage.presignPut({
      bucket: "private",
      key: "users/u1/assets/a1/logo.png",
      contentType: "image/png",
      contentLength: 1234,
      expiresInSeconds: 300,
    });
    const put = new URL(putUrl);
    expect(put.hostname).toBe("account-id.r2.cloudflarestorage.com");
    expect(decodeURIComponent(put.pathname)).toContain(
      "/clothing-private/users/u1/assets/a1/logo.png",
    );
    expect(put.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(put.searchParams.get("X-Amz-Signature")).toMatch(/^[0-9a-f]{64}$/u);
    expect(putUrl).not.toContain(FAKE_STORAGE_CONFIG.R2_SECRET_ACCESS_KEY);
    expect(put.pathname).not.toContain("clothing-public");

    const getUrl = await storage.presignGet({
      bucket: "private",
      key: "users/u1/exports/p1/e1/design.pdf",
      expiresInSeconds: 600,
      downloadFilename: "design.pdf",
    });
    const get = new URL(getUrl);
    expect(decodeURIComponent(get.pathname)).toContain(
      "/clothing-private/users/u1/exports/p1/e1/design.pdf",
    );
    expect(get.searchParams.get("X-Amz-Expires")).toBe("600");
    expect(get.searchParams.get("response-content-disposition")).toContain("attachment");
    expect(getUrl).not.toContain(FAKE_STORAGE_CONFIG.R2_SECRET_ACCESS_KEY);
  });

  it("refuses bucket/key mismatches and public source archives before signing", async () => {
    await expect(
      storage.presignPut({
        bucket: "public",
        key: "users/u1/assets/a1/logo.png",
        contentType: "image/png",
        expiresInSeconds: 60,
      }),
    ).rejects.toThrow();
    await expect(
      storage.presignGet({
        bucket: "private",
        key: "garments/classic-tee/v1/model.glb",
        expiresInSeconds: 60,
      }),
    ).rejects.toThrow();
    await expect(
      storage.presignPut({
        bucket: "public",
        key: "garments/classic-tee/v1/source.blend",
        contentType: "application/octet-stream",
        expiresInSeconds: 60,
      }),
    ).rejects.toThrow();
  });

  it("builds public URLs only for public catalogue keys", () => {
    expect(storage.publicUrl("garments/classic-tee/v1/model.glb")).toBe(
      "https://cdn.clothing.example/garments/classic-tee/v1/model.glb",
    );
    expect(() => storage.publicUrl("users/u1/assets/a1/logo.png")).toThrow();
  });
});

function glb(): Uint8Array {
  const bytes = new Uint8Array(12);
  bytes.set([0x67, 0x6c, 0x54, 0x46], 0);
  new DataView(bytes.buffer).setUint32(4, 2, true);
  new DataView(bytes.buffer).setUint32(8, 12, true);
  return bytes;
}

/** Minimal PNG header that image-size parses as width x height. */
function png(width = 1, height = 1): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(8, 13, false);
  bytes.set([0x49, 0x48, 0x44, 0x52], 12);
  view.setUint32(16, width, false);
  view.setUint32(20, height, false);
  bytes.set([8, 6, 0, 0, 0], 24);
  return bytes;
}

/** Minimal extended WebP (VP8X) header that image-size parses as width x height. */
function webp(width = 1, height = 1): Uint8Array {
  const bytes = new Uint8Array(30);
  const view = new DataView(bytes.buffer);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0);
  view.setUint32(4, 22, true);
  bytes.set([0x57, 0x45, 0x42, 0x50], 8);
  bytes.set([0x56, 0x50, 0x38, 0x58], 12);
  view.setUint32(16, 10, true);
  const w = width - 1;
  const h = height - 1;
  bytes[24] = w & 0xff;
  bytes[25] = (w >> 8) & 0xff;
  bytes[26] = (w >> 16) & 0xff;
  bytes[27] = h & 0xff;
  bytes[28] = (h >> 8) & 0xff;
  bytes[29] = (h >> 16) & 0xff;
  return bytes;
}

/** Minimal JPEG SOF0 header that image-size parses as width x height. */
function jpeg(width = 1, height = 1): Uint8Array {
  const bytes = new Uint8Array(11);
  bytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08], 0);
  const view = new DataView(bytes.buffer);
  view.setUint16(7, height, false);
  view.setUint16(9, width, false);
  return bytes;
}

/** Minimal KTX2 header that image-size parses as width x height. */
function ktx2(width = 1, height = 1): Uint8Array {
  const bytes = new Uint8Array(32);
  bytes.set([0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  const view = new DataView(bytes.buffer);
  view.setUint32(12, 0, true);
  view.setUint32(16, 1, true);
  view.setUint32(20, width, true);
  view.setUint32(24, height, true);
  return bytes;
}

function validFiles(): CatalogueUploadFile[] {
  return [
    {
      path: "manifest.json",
      data: new TextEncoder().encode(JSON.stringify(CLASSIC_TEE_PLACEHOLDER_MANIFEST)),
    },
    { path: "model.glb", data: glb() },
    { path: "thumbnail.webp", data: webp(512, 512) },
    { path: "textures/cotton-jersey-basecolor.png", data: png(1024, 1024) },
  ];
}

async function withEnv(
  overrides: Record<string, string | undefined>,
  run: () => Promise<void>,
): Promise<void> {
  const previous = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    previous.set(key, process.env[key]);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
  try {
    await run();
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

function recordingAdapter() {
  const puts: Array<{ bucket: StorageBucket; key: string; contentType: string }> = [];
  const adapter: StorageAdapter = {
    adapterName: "in-memory-test",
    async presignPut() {
      throw new Error("not used");
    },
    async presignGet() {
      throw new Error("not used");
    },
    async headObject() {
      return { exists: false };
    },
    async putObject(input) {
      puts.push({ bucket: input.bucket, key: input.key, contentType: input.contentType });
    },
    async deleteObject() {},
    publicUrl(key) {
      return `https://cdn.test/${key}`;
    },
  };
  return { adapter, puts };
}

describe("catalogue asset upload preparation", () => {
  it("validates the manifest and image signatures, then uploads only public-catalogue keys", async () => {
    const prepared = prepareCatalogueBundle({
      modelSlug: "classic-tee",
      version: "v1",
      files: validFiles(),
    });
    expect(prepared.uploads.map((upload) => upload.key)).toEqual([
      "garments/classic-tee/v1/manifest.json",
      "garments/classic-tee/v1/model.glb",
      "garments/classic-tee/v1/thumbnail.webp",
      "garments/classic-tee/v1/textures/cotton-jersey-basecolor.png",
    ]);
    expect(prepared.uploads.find((upload) => upload.key.endsWith("model.glb"))?.contentType).toBe(
      "model/gltf-binary",
    );

    const { adapter, puts } = recordingAdapter();
    const result = await uploadCatalogueBundle(adapter, {
      modelSlug: "classic-tee",
      version: "v1",
      files: validFiles(),
    });
    expect(result.uploadedKeys).toHaveLength(4);
    expect(
      puts.every(
        (put) => put.bucket === "public" && put.key.startsWith("garments/classic-tee/v1/"),
      ),
    ).toBe(true);
  });

  it("rejects an invalid manifest before opening the storage adapter", async () => {
    const files = validFiles();
    files[0] = {
      path: "manifest.json",
      data: new TextEncoder().encode(JSON.stringify({ schemaVersion: 1 })),
    };
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files }),
    ).toThrow(/Zod validation/);

    const { adapter, puts } = recordingAdapter();
    await expect(
      uploadCatalogueBundle(adapter, { modelSlug: "classic-tee", version: "v1", files }),
    ).rejects.toThrow(CatalogueAssetError);
    expect(puts).toHaveLength(0);
  });

  it.each([
    [
      "source .blend",
      () => [...validFiles(), { path: "source.blend", data: new Uint8Array([1, 2, 3]) }],
    ],
    [
      "source archive",
      () => [...validFiles(), { path: "textures/source.zip", data: new Uint8Array([1, 2, 3]) }],
    ],
    [
      "nested non-texture directory",
      () => [...validFiles(), { path: "assets/extra/model.glb", data: glb() }],
    ],
    ["missing model.glb", () => validFiles().filter((file) => file.path !== "model.glb")],
    ["missing thumbnail", () => validFiles().filter((file) => file.path !== "thumbnail.webp")],
    [
      "non-WebP thumbnail",
      () =>
        validFiles().map((file) =>
          file.path === "thumbnail.webp" ? { ...file, data: png(512, 512) } : file,
        ),
    ],
    [
      "non-GLB model",
      () =>
        validFiles().map((file) =>
          file.path === "model.glb" ? { ...file, data: new Uint8Array(32) } : file,
        ),
    ],
    [
      "texture with wrong magic bytes",
      () =>
        validFiles().map((file) =>
          file.path.startsWith("textures/") ? { ...file, data: webp(64, 64) } : file,
        ),
    ],
    [
      "unsupported texture extension",
      () => [...validFiles(), { path: "textures/notes.txt", data: new Uint8Array([1, 2, 3]) }],
    ],
    ["path traversal", () => [...validFiles(), { path: "textures/../escape.png", data: png() }]],
  ])("rejects %s", (_label, build) => {
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: build() }),
    ).toThrow(CatalogueAssetError);
  });

  it("rejects invalid slugs, versions and oversized thumbnails", () => {
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "Classic Tee", version: "v1", files: validFiles() }),
    ).toThrow(CatalogueAssetError);
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "classic-tee", version: "1", files: validFiles() }),
    ).toThrow(CatalogueAssetError);
    expect(() =>
      prepareCatalogueBundle({
        modelSlug: "classic-tee",
        version: "v1",
        files: validFiles(),
        maxImageBytes: 4,
      }),
    ).toThrow(/size limit/);
  });

  it("accepts valid PNG, JPEG, WebP and KTX2 textures at or within the dimension limit", () => {
    const files: CatalogueUploadFile[] = [
      ...validFiles(),
      { path: "textures/pattern.png", data: png(4096, 4096) },
      { path: "textures/photo.jpg", data: jpeg(1024, 512) },
      { path: "textures/fabric.webp", data: webp(32, 2048) },
      { path: "textures/weave.ktx2", data: ktx2(256, 256) },
    ];
    const prepared = prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files });
    const textureKeys = prepared.uploads
      .map((upload) => upload.key)
      .filter((key) => key.includes("/textures/"));
    expect(textureKeys).toEqual([
      "garments/classic-tee/v1/textures/cotton-jersey-basecolor.png",
      "garments/classic-tee/v1/textures/fabric.webp",
      "garments/classic-tee/v1/textures/pattern.png",
      "garments/classic-tee/v1/textures/photo.jpg",
      "garments/classic-tee/v1/textures/weave.ktx2",
    ]);
  });

  it("rejects a thumbnail wider than the 4096 px default and never calls the storage adapter", async () => {
    const files = validFiles().map((file) =>
      file.path === "thumbnail.webp" ? { ...file, data: webp(4097, 512) } : file,
    );
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files }),
    ).toThrow(/thumbnail\.webp dimensions 4097x512 px exceed the configured 4096x4096 px limit/);

    const { adapter, puts } = recordingAdapter();
    await expect(
      uploadCatalogueBundle(adapter, { modelSlug: "classic-tee", version: "v1", files }),
    ).rejects.toBeInstanceOf(CatalogueAssetError);
    expect(puts).toHaveLength(0);
  });

  it("rejects a texture taller than the 4096 px default and never calls the storage adapter", async () => {
    const files: CatalogueUploadFile[] = [
      ...validFiles(),
      { path: "textures/tall.png", data: png(1024, 4097) },
    ];
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files }),
    ).toThrow(
      /textures\/tall\.png dimensions 1024x4097 px exceed the configured 4096x4096 px limit/,
    );

    const { adapter, puts } = recordingAdapter();
    await expect(
      uploadCatalogueBundle(adapter, { modelSlug: "classic-tee", version: "v1", files }),
    ).rejects.toBeInstanceOf(CatalogueAssetError);
    expect(puts).toHaveLength(0);
  });

  it.each([
    [
      "truncated PNG header",
      (files: CatalogueUploadFile[]) =>
        files.map((file) =>
          file.path.startsWith("textures/") ? { ...file, data: png(512, 512).slice(0, 20) } : file,
        ),
    ],
    [
      "truncated WebP header",
      (files: CatalogueUploadFile[]) =>
        files.map((file) =>
          file.path === "thumbnail.webp" ? { ...file, data: webp(512, 512).slice(0, 20) } : file,
        ),
    ],
    [
      "zero-dimension PNG",
      (files: CatalogueUploadFile[]) =>
        files.map((file) =>
          file.path.startsWith("textures/") ? { ...file, data: png(0, 0) } : file,
        ),
    ],
    [
      "JPEG signature with garbage payload",
      (files: CatalogueUploadFile[]) => [
        ...files,
        { path: "textures/broken.jpg", data: new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0x01]) },
      ],
    ],
    [
      "truncated KTX2 header",
      (files: CatalogueUploadFile[]) => [
        ...files,
        { path: "textures/broken.ktx2", data: ktx2(64, 64).slice(0, 20) },
      ],
    ],
    [
      "PNG bytes masquerading as thumbnail.webp",
      (files: CatalogueUploadFile[]) =>
        files.map((file) =>
          file.path === "thumbnail.webp" ? { ...file, data: png(512, 512) } : file,
        ),
    ],
    [
      "WebP bytes masquerading as a .png texture",
      (files: CatalogueUploadFile[]) =>
        files.map((file) =>
          file.path.startsWith("textures/") ? { ...file, data: webp(64, 64) } : file,
        ),
    ],
  ])("rejects malformed or mislabelled images: %s (no upload)", async (_label, mutate) => {
    const files = mutate(validFiles());
    expect(() =>
      prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files }),
    ).toThrow(CatalogueAssetError);

    const { adapter, puts } = recordingAdapter();
    await expect(
      uploadCatalogueBundle(adapter, { modelSlug: "classic-tee", version: "v1", files }),
    ).rejects.toBeInstanceOf(CatalogueAssetError);
    expect(puts).toHaveLength(0);
  });

  it("honours UPLOAD_MAX_DIMENSION_PX configuration changes for width and height", async () => {
    const withSmallImages = (extra: CatalogueUploadFile): CatalogueUploadFile[] => [
      ...validFiles().map((file) => {
        if (file.path === "thumbnail.webp") return { ...file, data: webp(64, 64) };
        if (file.path.startsWith("textures/")) return { ...file, data: png(64, 64) };
        return file;
      }),
      extra,
    ];
    const atLimit = withSmallImages({ path: "textures/limit.png", data: png(128, 128) });
    const tooWide = withSmallImages({ path: "textures/limit.png", data: png(129, 128) });
    const tooTall = withSmallImages({ path: "textures/limit.png", data: png(128, 129) });

    await withEnv({ UPLOAD_MAX_DIMENSION_PX: "128" }, async () => {
      expect(() =>
        prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: atLimit }),
      ).not.toThrow();
      expect(() =>
        prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: tooWide }),
      ).toThrow(/dimensions 129x128 px exceed the configured 128x128 px limit/);
      expect(() =>
        prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: tooTall }),
      ).toThrow(/dimensions 128x129 px exceed the configured 128x128 px limit/);

      const { adapter, puts } = recordingAdapter();
      await expect(
        uploadCatalogueBundle(adapter, { modelSlug: "classic-tee", version: "v1", files: tooWide }),
      ).rejects.toBeInstanceOf(CatalogueAssetError);
      expect(puts).toHaveLength(0);
    });

    // With the limit raised again the same 129 px image is accepted.
    await withEnv({ UPLOAD_MAX_DIMENSION_PX: "512" }, async () => {
      expect(() =>
        prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: tooWide }),
      ).not.toThrow();
      const { adapter, puts } = recordingAdapter();
      const result = await uploadCatalogueBundle(adapter, {
        modelSlug: "classic-tee",
        version: "v1",
        files: tooWide,
      });
      expect(result.uploadedKeys).toHaveLength(5);
      expect(puts).toHaveLength(5);
    });
  });

  it("fails closed on an invalid UPLOAD_MAX_DIMENSION_PX value", async () => {
    await withEnv({ UPLOAD_MAX_DIMENSION_PX: "32" }, async () => {
      expect(() =>
        prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: validFiles() }),
      ).toThrow(EnvValidationError);
    });
    await withEnv({ UPLOAD_MAX_DIMENSION_PX: "not-a-number" }, async () => {
      expect(() =>
        prepareCatalogueBundle({ modelSlug: "classic-tee", version: "v1", files: validFiles() }),
      ).toThrow(EnvValidationError);
    });
  });
});
