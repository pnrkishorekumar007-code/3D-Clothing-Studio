import "dotenv/config";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { getStorageAdapter } from "@/server/storage";
import {
  CatalogueAssetError,
  prepareCatalogueBundle,
  putPreparedCatalogueUploads,
  type CatalogueUploadFile,
} from "@/server/storage/catalogueUpload";

async function readBundleFiles(rootDir: string): Promise<CatalogueUploadFile[]> {
  const root = path.resolve(rootDir);
  const files: CatalogueUploadFile[] = [];

  async function walk(dir: string, relativeDir: string): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const absolute = path.join(dir, entry.name);
      const relative = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) {
        throw new CatalogueAssetError(`Symbolic links are not allowed: ${relative}`);
      }
      if (entry.isDirectory()) {
        if (relative !== "textures") {
          throw new CatalogueAssetError(
            `Directory not allowed in the public catalogue bundle: ${relative}`,
          );
        }
        await walk(absolute, relative);
      } else if (entry.isFile()) {
        files.push({ path: relative, data: new Uint8Array(await readFile(absolute)) });
      } else {
        throw new CatalogueAssetError(`Unsupported filesystem entry: ${relative}`);
      }
    }
  }

  await walk(root, "");
  return files;
}

function parseCli(): { slug: string; version: string; dir: string } {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      options: {
        slug: { type: "string" },
        version: { type: "string" },
        dir: { type: "string" },
      },
      allowPositionals: false,
    });
  } catch (error) {
    throw new CatalogueAssetError(error instanceof Error ? error.message : "Invalid arguments.");
  }
  const { slug, version, dir } = parsed.values as {
    slug?: unknown;
    version?: unknown;
    dir?: unknown;
  };
  if (typeof slug !== "string" || typeof version !== "string" || typeof dir !== "string") {
    throw new CatalogueAssetError(
      "Usage: npm run assets:upload -- --slug <model-slug> --version <vN> --dir <bundle-directory>",
    );
  }
  return { slug, version, dir };
}

async function main(): Promise<void> {
  const { slug, version, dir } = parseCli();
  const files = await readBundleFiles(dir);
  // Validate manifest, signatures, sizes and pixel dimensions before reading R2 config or
  // touching the storage adapter, so rejected assets can never reach R2.
  const prepared = prepareCatalogueBundle({ modelSlug: slug, version, files });
  const storage = getStorageAdapter();
  const uploadedKeys = await putPreparedCatalogueUploads(storage, prepared);
  console.log(
    JSON.stringify(
      {
        ok: true,
        modelSlug: slug,
        version,
        uploadedKeys,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(
    `Catalogue asset upload failed: ${error instanceof Error ? error.message : "unknown error"}`,
  );
  process.exitCode = 1;
});
