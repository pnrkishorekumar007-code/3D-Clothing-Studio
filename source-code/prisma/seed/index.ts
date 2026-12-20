import "dotenv/config";
import { getPrisma } from "../../server/db/prisma";
import { garmentManifestSchema } from "../../shared/schemas/manifest";
import {
  CATALOGUE_ASSET_KEYS,
  CLASSIC_TEE_PLACEHOLDER_MANIFEST,
  SEED_CATEGORY,
  SEED_MATERIALS,
  SEED_MODEL,
  SEED_TEXTURES,
} from "./seedData";

/**
 * Idempotent development seed (D14): one category, the draft classic-tee model with v1 and a
 * Zod-validated placeholder manifest, materials and normalised texture rows. It does not
 * upload files to R2 and does not mark unreviewed assets as published or active.
 */
async function seed(): Promise<void> {
  const db = getPrisma();
  const manifest = garmentManifestSchema.parse(CLASSIC_TEE_PLACEHOLDER_MANIFEST);

  const category = await db.productCategory.upsert({
    where: { slug: SEED_CATEGORY.slug },
    create: { ...SEED_CATEGORY },
    update: {
      name: SEED_CATEGORY.name,
      description: SEED_CATEGORY.description,
      kind: SEED_CATEGORY.kind,
      status: SEED_CATEGORY.status,
      sortOrder: SEED_CATEGORY.sortOrder,
    },
  });

  const materialsBySlug = new Map<string, { id: string }>();
  for (const material of SEED_MATERIALS) {
    const row = await db.material.upsert({
      where: { slug: material.slug },
      create: { ...material, categoryId: category.id },
      update: {
        name: material.name,
        defaultColorHex: material.defaultColorHex,
        metalness: material.metalness,
        roughness: material.roughness,
        uvScale: material.uvScale,
        status: material.status,
        categoryId: category.id,
      },
      select: { id: true },
    });
    materialsBySlug.set(material.slug, row);
  }

  for (const texture of SEED_TEXTURES) {
    const material = materialsBySlug.get(texture.materialSlug);
    if (!material) {
      throw new Error(`Seed texture references unknown material: ${texture.materialSlug}`);
    }
    // Texture has no natural unique key; replace the seeded row for that material/type so
    // repeated seed runs stay idempotent without touching other materials.
    await db.$transaction([
      db.texture.deleteMany({ where: { materialId: material.id, type: texture.type } }),
      db.texture.create({
        data: {
          materialId: material.id,
          type: texture.type,
          storageKey: texture.storageKey,
          format: texture.format,
        },
      }),
    ]);
  }

  const defaultMaterial = materialsBySlug.get("cotton-jersey");
  if (!defaultMaterial) {
    throw new Error("Seed default material is missing.");
  }

  const model = await db.garmentModel.upsert({
    where: { categoryId_slug: { categoryId: category.id, slug: SEED_MODEL.slug } },
    create: {
      categoryId: category.id,
      slug: SEED_MODEL.slug,
      name: SEED_MODEL.name,
      description: SEED_MODEL.description,
      status: SEED_MODEL.status,
      thumbnailAssetKey: CATALOGUE_ASSET_KEYS.thumbnail,
      defaultMaterialId: defaultMaterial.id,
    },
    update: {
      name: SEED_MODEL.name,
      description: SEED_MODEL.description,
      status: SEED_MODEL.status,
      thumbnailAssetKey: CATALOGUE_ASSET_KEYS.thumbnail,
      defaultMaterialId: defaultMaterial.id,
    },
  });

  const version = await db.garmentModelVersion.upsert({
    where: {
      garmentModelId_versionLabel: {
        garmentModelId: model.id,
        versionLabel: SEED_MODEL.versionLabel,
      },
    },
    create: {
      garmentModelId: model.id,
      versionLabel: SEED_MODEL.versionLabel,
      modelAssetKey: CATALOGUE_ASSET_KEYS.model,
      manifestAssetKey: CATALOGUE_ASSET_KEYS.manifest,
      manifest,
      polycount: null,
      publishedAt: null,
      isActive: false,
    },
    update: {
      modelAssetKey: CATALOGUE_ASSET_KEYS.model,
      manifestAssetKey: CATALOGUE_ASSET_KEYS.manifest,
      manifest,
    },
  });

  await db.garmentModel.update({
    where: { id: model.id },
    data: { activeVersionId: version.id },
  });

  console.log(
    JSON.stringify(
      {
        seeded: {
          category: category.slug,
          model: model.slug,
          version: version.versionLabel,
          materials: SEED_MATERIALS.map((material) => material.slug),
          textures: SEED_TEXTURES.length,
        },
      },
      null,
      2,
    ),
  );
}

seed()
  .catch((error: unknown) => {
    console.error("Database seed failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const { disconnectPrisma } = await import("../../server/db/prisma");
    await disconnectPrisma();
  });
