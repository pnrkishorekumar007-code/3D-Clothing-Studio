import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPrisma } from "@/server/db/prisma";
import { registerViaApi, TEST_PASSWORD, truncateAll } from "../helpers/api";

const db = () => getPrisma();

async function createCatalogAndProject() {
  const user = await db().user.create({
    data: { email: `owner-${randomUUID()}@example.com`, passwordHash: "x", displayName: "Owner" },
  });
  const category = await db().productCategory.create({
    data: { slug: `cat-${randomUUID().slice(0, 8)}`, name: "Category" },
  });
  const material = await db().material.create({
    data: { slug: `mat-${randomUUID().slice(0, 8)}`, name: "Material" },
  });
  const model = await db().garmentModel.create({
    data: {
      categoryId: category.id,
      slug: "classic-tee",
      name: "Classic Tee",
      defaultMaterialId: material.id,
    },
  });
  const version = await db().garmentModelVersion.create({
    data: {
      garmentModelId: model.id,
      versionLabel: "v1",
      modelAssetKey: "garments/classic-tee/v1/model.glb",
      manifest: { schemaVersion: 1 },
    },
  });
  const project = await db().project.create({
    data: {
      userId: user.id,
      garmentModelId: model.id,
      garmentModelVersionId: version.id,
      name: "My Tee",
    },
  });
  return { user, category, material, model, project, version };
}

describe("database constraints, append-only guarantees and seed data", () => {
  beforeEach(async () => {
    await truncateAll();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("uses UUID keys and the approved table set with no print_areas table", async () => {
    const { project } = await createCatalogAndProject();
    expect(project.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
    );
    const tables = await db().$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
      ORDER BY tablename
    `;
    const names = tables.map((row) => row.tablename);
    expect(names).toEqual([
      "design_configurations",
      "exports",
      "garment_model_versions",
      "garment_models",
      "internal_rate_limit_buckets",
      "materials",
      "product_categories",
      "projects",
      "sessions",
      "textures",
      "uploaded_assets",
      "users",
    ]);
    expect(names).not.toContain("print_areas");
    expect(names).not.toContain("projects_print_areas");
  });

  it("enforces append-only design_configurations via triggers, unique versions, and state checks", async () => {
    const { project } = await createCatalogAndProject();
    const first = await db().designConfiguration.create({
      data: {
        projectId: project.id,
        version: 1,
        schemaVersion: 1,
        designState: { activePanelKey: "front" },
      },
    });
    const second = await db().designConfiguration.create({
      data: {
        projectId: project.id,
        version: 2,
        schemaVersion: 1,
        designState: { activePanelKey: "back" },
      },
    });

    // Raw UPDATE/DELETE hit the append-only trigger (Prisma maps the restrict_violation SQLSTATE to a generic error).
    await expect(
      db().$executeRawUnsafe(
        `UPDATE design_configurations SET schema_version = 2 WHERE id = $1::uuid`,
        first.id,
      ),
    ).rejects.toThrow(/append-only/);
    await expect(
      db().designConfiguration.update({ where: { id: first.id }, data: { schemaVersion: 2 } }),
    ).rejects.toThrow();
    await expect(
      db().$executeRawUnsafe(`DELETE FROM design_configurations WHERE id = $1::uuid`, second.id),
    ).rejects.toThrow(/append-only/);
    await expect(db().designConfiguration.delete({ where: { id: second.id } })).rejects.toThrow();
    await expect(
      db().designConfiguration.create({
        data: { projectId: project.id, version: 1, schemaVersion: 1, designState: {} },
      }),
    ).rejects.toThrow();
    await expect(
      db().designConfiguration.create({
        data: {
          projectId: project.id,
          version: 3,
          schemaVersion: 1,
          designState: [] as unknown as object,
        },
      }),
    ).rejects.toThrow();
    await expect(db().designConfiguration.count()).resolves.toBe(2);
  });

  it("enforces export provenance CHECK constraints and append-only triggers", async () => {
    const { user, project } = await createCatalogAndProject();
    const config = await db().designConfiguration.create({
      data: {
        projectId: project.id,
        version: 1,
        schemaVersion: 1,
        designState: { activePanelKey: "front" },
      },
    });
    const exportId = randomUUID();
    const base = {
      id: exportId,
      projectId: project.id,
      userId: user.id,
      type: "spec_pdf" as const,
      filename: "design.pdf",
      storageKey: `users/${user.id}/exports/${project.id}/${exportId}/design.pdf`,
      mimeType: "application/pdf",
      sizeBytes: 1024,
      status: "ready" as const,
    };

    const saved = await db().export.create({
      data: {
        ...base,
        sourceType: "saved",
        designConfigurationId: config.id,
        designVersion: config.version,
      },
    });
    expect(saved.unsavedStateId).toBeNull();

    const unsavedId = randomUUID();
    const unsaved = await db().export.create({
      data: {
        ...base,
        id: unsavedId,
        storageKey: `users/${user.id}/exports/${project.id}/${unsavedId}/design.pdf`,
        sourceType: "unsaved",
        unsavedStateId: randomUUID(),
      },
    });
    expect(unsaved.designConfigurationId).toBeNull();

    const badId = randomUUID();
    const badBase = {
      ...base,
      id: badId,
      storageKey: `users/${user.id}/exports/${project.id}/${badId}/design.pdf`,
    };
    // saved requires both design fields; unsaved forbids saved fields and requires unsaved_state_id.
    await expect(
      db().export.create({
        data: { ...badBase, sourceType: "saved", designConfigurationId: config.id },
      }),
    ).rejects.toThrow();
    await expect(
      db().export.create({ data: { ...badBase, sourceType: "unsaved" } }),
    ).rejects.toThrow();
    await expect(
      db().export.create({
        data: {
          ...badBase,
          sourceType: "unsaved",
          unsavedStateId: randomUUID(),
          designConfigurationId: config.id,
        },
      }),
    ).rejects.toThrow();
    // storage key must stay inside the user's private export namespace. (Path traversal like
    // `..` is rejected at the API/storage-adapter key boundary; R2 treats it as literal text.)
    await expect(
      db().export.create({
        data: {
          ...base,
          id: badId,
          storageKey: `users/${randomUUID()}/exports/${project.id}/${badId}/design.pdf`,
          sourceType: "unsaved",
          unsavedStateId: randomUUID(),
        },
      }),
    ).rejects.toThrow();
    await expect(
      db().export.create({
        data: {
          ...base,
          id: badId,
          storageKey: `garments/classic-tee/v1/design.pdf`,
          sourceType: "unsaved",
          unsavedStateId: randomUUID(),
        },
      }),
    ).rejects.toThrow();

    await expect(
      db().$executeRawUnsafe(
        `UPDATE exports SET filename = 'renamed.pdf' WHERE id = $1::uuid`,
        saved.id,
      ),
    ).rejects.toThrow(/append-only/);
    await expect(
      db().export.update({ where: { id: saved.id }, data: { filename: "renamed.pdf" } }),
    ).rejects.toThrow();
    await expect(
      db().$executeRawUnsafe(`DELETE FROM exports WHERE id = $1::uuid`, unsaved.id),
    ).rejects.toThrow(/append-only/);
    await expect(db().export.delete({ where: { id: unsaved.id } })).rejects.toThrow();
    await expect(db().export.count()).resolves.toBe(2);
  });

  it("enforces session mutation rules, lowercase email, and private asset key checks", async () => {
    const registered = await registerViaApi("constraints@example.com");
    expect(registered.status).toBe(201);
    const user = await db().user.findUniqueOrThrow({ where: { email: "constraints@example.com" } });

    await expect(
      db().user.create({
        data: { email: "Upper@Example.com", passwordHash: "x", displayName: "Upper" },
      }),
    ).rejects.toThrow();
    const duplicate = await registerViaApi("CONSTRAINTS@example.com");
    expect(duplicate.status).toBe(201);

    const now = new Date();
    const session = await db().session.create({
      data: {
        userId: user.id,
        tokenHash: "a".repeat(64),
        expiresAt: new Date(now.getTime() + 60_000),
        createdAt: now,
      },
    });
    // sessions are mutable for revocation bookkeeping.
    const revoked = await db().session.update({
      where: { id: session.id },
      data: { revokedAt: now },
    });
    expect(revoked.revokedAt).not.toBeNull();
    const refreshed = await db().session.update({
      where: { id: session.id },
      data: { revokedAt: null, updatedAt: new Date(now.getTime() + 1000) },
    });
    expect(refreshed.revokedAt).toBeNull();

    // invalid token hash format and expiry ordering are rejected.
    await expect(
      db().session.create({
        data: {
          userId: user.id,
          tokenHash: "not-a-hash",
          expiresAt: new Date(now.getTime() + 60_000),
        },
      }),
    ).rejects.toThrow();
    await expect(
      db().session.create({
        data: {
          userId: user.id,
          tokenHash: "b".repeat(64),
          expiresAt: new Date(now.getTime() - 60_000),
          createdAt: now,
        },
      }),
    ).rejects.toThrow();
    // token_hash is unique.
    await expect(
      db().session.create({
        data: {
          userId: user.id,
          tokenHash: "a".repeat(64),
          expiresAt: new Date(now.getTime() + 60_000),
        },
      }),
    ).rejects.toThrow();

    // users with sessions cannot be hard-deleted.
    await expect(db().user.delete({ where: { id: user.id } })).rejects.toThrow();

    const assetId = randomUUID();
    const asset = await db().uploadedAsset.create({
      data: {
        id: assetId,
        userId: user.id,
        kind: "image",
        storageKey: `users/${user.id}/assets/${assetId}/logo.png`,
        originalFilename: "logo.png",
        mimeType: "image/png",
        sizeBytes: 2048,
      },
    });
    expect(asset.status).toBe("pending");
    await expect(
      db().uploadedAsset.create({
        data: {
          userId: user.id,
          kind: "image",
          storageKey: "garments/classic-tee/v1/logo.png",
          originalFilename: "logo.png",
          mimeType: "image/png",
          sizeBytes: 10,
        },
      }),
    ).rejects.toThrow();
    // Uppercase token hashes violate the lowercase SHA-256 hex CHECK.
    await expect(
      db().session.create({
        data: {
          userId: user.id,
          tokenHash: "C".repeat(64),
          expiresAt: new Date(now.getTime() + 60_000),
        },
      }),
    ).rejects.toThrow();
    void TEST_PASSWORD;
  });

  it("enforces normalised texture relationships, material constraints, and material-delete cascade", async () => {
    const material = await db().material.create({
      data: {
        slug: "texture-material",
        name: "Texture Material",
        defaultColorHex: "#112233",
        metalness: 0.25,
        roughness: 0.75,
        uvScale: 2,
      },
    });
    const other = await db().material.create({
      data: { slug: "texture-material-other", name: "Other Material" },
    });
    const base = await db().texture.create({
      data: {
        materialId: material.id,
        type: "base_color",
        storageKey: "garments/classic-tee/v1/textures/base.png",
        format: "png",
        width: 1024,
        height: 1024,
      },
    });
    await db().texture.createMany({
      data: [
        {
          materialId: material.id,
          type: "normal",
          storageKey: "garments/classic-tee/v1/textures/normal.png",
          format: "png",
        },
        {
          materialId: material.id,
          type: "roughness",
          storageKey: "garments/classic-tee/v1/textures/roughness.png",
          format: "png",
        },
        {
          materialId: other.id,
          type: "base_color",
          storageKey: "garments/classic-tee/v1/textures/other.png",
          format: "png",
        },
      ],
    });
    expect(base.materialId).toBe(material.id);

    // Textures are a separate normalised table joined to materials.
    const loaded = await db().material.findUniqueOrThrow({
      where: { id: material.id },
      include: { textures: { orderBy: { type: "asc" }, select: { type: true } } },
    });
    expect(loaded.textures.map((texture) => texture.type)).toEqual([
      "base_color",
      "normal",
      "roughness",
    ]);
    expect(await db().texture.count({ where: { materialId: other.id } })).toBe(1);

    // FK and CHECK constraints on textures and materials.
    await expect(
      db().texture.create({
        data: {
          materialId: randomUUID(),
          type: "other",
          storageKey: "garments/classic-tee/v1/textures/orphan.png",
          format: "png",
        },
      }),
    ).rejects.toThrow();
    await expect(
      db().texture.create({
        data: {
          materialId: other.id,
          type: "normal",
          storageKey: "garments/classic-tee/v1/textures/zero.png",
          format: "png",
          width: 0,
        },
      }),
    ).rejects.toThrow();
    await expect(
      db().material.create({ data: { slug: "bad-metalness", name: "Bad", metalness: 1.5 } }),
    ).rejects.toThrow();
    await expect(
      db().material.create({ data: { slug: "bad-roughness", name: "Bad", roughness: -0.1 } }),
    ).rejects.toThrow();
    await expect(
      db().material.create({ data: { slug: "bad-uv", name: "Bad", uvScale: 0 } }),
    ).rejects.toThrow();
    await expect(
      db().material.create({ data: { slug: "bad-color", name: "Bad", defaultColorHex: "red" } }),
    ).rejects.toThrow();
    await expect(
      db().material.create({ data: { slug: "texture-material-other", name: "Duplicate Slug" } }),
    ).rejects.toThrow();

    // Deleting a material cascades its own textures and leaves other materials untouched.
    await db().material.delete({ where: { id: material.id } });
    expect(await db().texture.count()).toBe(1);
    expect(await db().texture.count({ where: { materialId: other.id } })).toBe(1);
  });

  it("scopes design configuration versions per project and enforces project/export foreign keys", async () => {
    const { user, category, model, version, project } = await createCatalogAndProject();
    const config = await db().designConfiguration.create({
      data: {
        projectId: project.id,
        version: 1,
        schemaVersion: 1,
        designState: { activePanelKey: "front" },
      },
    });

    // Unique (project_id, version): duplicate in the same project fails...
    await expect(
      db().designConfiguration.create({
        data: {
          projectId: project.id,
          version: 1,
          schemaVersion: 1,
          designState: { activePanelKey: "back" },
        },
      }),
    ).rejects.toThrow();
    // ...while another project can use the same version number.
    const secondProject = await db().project.create({
      data: {
        userId: user.id,
        garmentModelId: model.id,
        garmentModelVersionId: version.id,
        name: "Second Tee",
      },
    });
    const secondConfig = await db().designConfiguration.create({
      data: {
        projectId: secondProject.id,
        version: 1,
        schemaVersion: 1,
        designState: { activePanelKey: "front" },
      },
    });
    expect(secondConfig.version).toBe(1);

    // Project foreign keys must reference existing user/model/version rows.
    await expect(
      db().project.create({
        data: {
          userId: randomUUID(),
          garmentModelId: model.id,
          garmentModelVersionId: version.id,
          name: "Unknown User",
        },
      }),
    ).rejects.toThrow();
    await expect(
      db().project.create({
        data: {
          userId: user.id,
          garmentModelId: randomUUID(),
          garmentModelVersionId: version.id,
          name: "Unknown Model",
        },
      }),
    ).rejects.toThrow();
    await expect(
      db().project.create({
        data: {
          userId: user.id,
          garmentModelId: model.id,
          garmentModelVersionId: randomUUID(),
          name: "Unknown Version",
        },
      }),
    ).rejects.toThrow();

    // Current configuration pointer is unique per project, unique globally, and must exist.
    await db().project.update({
      where: { id: project.id },
      data: { currentDesignConfigurationId: config.id },
    });
    await expect(
      db().project.update({
        where: { id: secondProject.id },
        data: { currentDesignConfigurationId: config.id },
      }),
    ).rejects.toThrow();
    await expect(
      db().project.update({
        where: { id: project.id },
        data: { currentDesignConfigurationId: randomUUID() },
      }),
    ).rejects.toThrow();

    // Export provenance FK requires design_configuration_id/design_version to point at a real pair.
    const exportId = randomUUID();
    await expect(
      db().export.create({
        data: {
          id: exportId,
          projectId: project.id,
          userId: user.id,
          type: "spec_pdf",
          filename: "spec.pdf",
          storageKey: `users/${user.id}/exports/${project.id}/${exportId}/spec.pdf`,
          mimeType: "application/pdf",
          sizeBytes: 10,
          sourceType: "saved",
          designConfigurationId: config.id,
          designVersion: config.version + 1,
        },
      }),
    ).rejects.toThrow();

    // Referenced users, projects, garment models/versions and categories cannot be deleted.
    await expect(db().project.delete({ where: { id: project.id } })).rejects.toThrow();
    await expect(db().user.delete({ where: { id: user.id } })).rejects.toThrow();
    await expect(db().garmentModelVersion.delete({ where: { id: version.id } })).rejects.toThrow();
    await expect(db().garmentModel.delete({ where: { id: model.id } })).rejects.toThrow();
    await expect(db().productCategory.delete({ where: { id: category.id } })).rejects.toThrow();
  });

  it("enforces catalogue natural/scoped uniqueness and asset ownership restrictions", async () => {
    const { user, category, model, version } = await createCatalogAndProject();
    await expect(
      db().productCategory.create({ data: { slug: category.slug, name: "Duplicate Category" } }),
    ).rejects.toThrow();
    await expect(
      db().garmentModel.create({
        data: { categoryId: category.id, slug: model.slug, name: "Duplicate Model" },
      }),
    ).rejects.toThrow();
    await expect(
      db().garmentModelVersion.create({
        data: {
          garmentModelId: model.id,
          versionLabel: version.versionLabel,
          modelAssetKey: "garments/classic-tee/v1/model.glb",
          manifest: { schemaVersion: 1 },
        },
      }),
    ).rejects.toThrow();

    // Model slugs and version labels are unique per parent, not globally.
    const otherCategory = await db().productCategory.create({
      data: { slug: "other-category", name: "Other Category" },
    });
    const otherModel = await db().garmentModel.create({
      data: { categoryId: otherCategory.id, slug: model.slug, name: "Same Slug Other Category" },
    });
    const otherVersion = await db().garmentModelVersion.create({
      data: {
        garmentModelId: otherModel.id,
        versionLabel: version.versionLabel,
        modelAssetKey: "garments/classic-tee/v1/model.glb",
        manifest: { schemaVersion: 1 },
      },
    });
    expect(otherVersion.versionLabel).toBe(version.versionLabel);

    // Direct duplicate email insert is rejected by the unique index.
    await expect(
      db().user.create({
        data: { email: user.email, passwordHash: "x", displayName: "Duplicate Email" },
      }),
    ).rejects.toThrow();

    // A user owning an uploaded asset cannot be hard-deleted.
    const owner = await db().user.create({
      data: { email: "asset-owner@example.com", passwordHash: "x", displayName: "Asset Owner" },
    });
    const assetId = randomUUID();
    await db().uploadedAsset.create({
      data: {
        id: assetId,
        userId: owner.id,
        kind: "image",
        storageKey: `users/${owner.id}/assets/${assetId}/artwork.png`,
        originalFilename: "artwork.png",
        mimeType: "image/png",
        sizeBytes: 512,
      },
    });
    await expect(db().user.delete({ where: { id: owner.id } })).rejects.toThrow();
    // Missing user FK rejects; malformed private key namespace also rejects.
    await expect(
      db().uploadedAsset.create({
        data: {
          userId: randomUUID(),
          kind: "image",
          storageKey: "garments/classic-tee/v1/artwork.png",
          originalFilename: "artwork.png",
          mimeType: "image/png",
          sizeBytes: 512,
        },
      }),
    ).rejects.toThrow();
    // Project name CHECK rejects blank names.
    await expect(
      db().project.create({
        data: {
          userId: user.id,
          garmentModelId: model.id,
          garmentModelVersionId: version.id,
          name: "   ",
        },
      }),
    ).rejects.toThrow();
  });
});
