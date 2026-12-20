import { garmentManifestSchema, type GarmentManifest } from "../../shared/schemas/manifest";

/**
 * Placeholder catalogue defaults for local/dev seed. The GLB, manifest, thumbnail and texture
 * files are NOT production-certified and are not present in the public bucket until reviewed
 * assets are uploaded with `npm run assets:upload`. UV bounds and print-area dimensions must be
 * validated against a real T-shirt GLB in Phase 4 (D8).
 */
export const CLASSIC_TEE_PLACEHOLDER_MANIFEST: GarmentManifest = garmentManifestSchema.parse({
  schemaVersion: 1,
  panels: [
    { key: "front", label: "Front", order: 0, widthPx: 1024, heightPx: 1024 },
    { key: "back", label: "Back", order: 1, widthPx: 1024, heightPx: 1024 },
  ],
  printAreas: [
    {
      key: "front-chest",
      panelKey: "front",
      uvBounds: {
        origin: { x: 0.3, y: 0.25 },
        width: 0.4,
        height: 0.4,
        rotationDeg: 0,
        flipX: false,
        flipY: false,
      },
      printWidthPx: 1024,
      printHeightPx: 1024,
      safeMarginPx: 32,
    },
    {
      key: "back-full",
      panelKey: "back",
      uvBounds: {
        origin: { x: 0.2, y: 0.15 },
        width: 0.6,
        height: 0.6,
        rotationDeg: 0,
        flipX: false,
        flipY: false,
      },
      printWidthPx: 1024,
      printHeightPx: 1024,
      safeMarginPx: 32,
    },
  ],
  materialSlots: [
    {
      key: "body",
      label: "Shirt body",
      editableColor: true,
      defaultMaterialSlug: "cotton-jersey",
      defaultColorHex: "#f5f5f5",
    },
  ],
  views: [
    { key: "front", label: "Front", camera: { position: [0, 1.2, 3], target: [0, 1, 0] } },
    { key: "back", label: "Back", camera: { position: [0, 1.2, -3], target: [0, 1, 0] } },
  ],
  defaults: {
    activePanelKey: "front",
    materialSelections: {
      body: { materialSlug: "cotton-jersey", colorHex: "#f5f5f5" },
    },
  },
  coordinates: { upAxis: "Y", frontAxis: "+Z", unit: "meter" },
});

export const SEED_CATEGORY = {
  slug: "tshirts",
  name: "T-Shirts",
  description: "Custom printed T-shirts.",
  kind: "apparel" as const,
  status: "active" as const,
  sortOrder: 1,
};

export const SEED_MODEL = {
  slug: "classic-tee",
  name: "Classic Tee",
  description: "Placeholder T-shirt catalogue entry until reviewed GLB assets are uploaded.",
  status: "draft" as const,
  versionLabel: "v1",
};

export const SEED_MATERIALS = [
  {
    slug: "cotton-jersey",
    name: "Cotton Jersey",
    defaultColorHex: "#f5f5f5",
    metalness: 0,
    roughness: 0.85,
    uvScale: 1,
    status: "active" as const,
  },
  {
    slug: "heavyweight-cotton",
    name: "Heavyweight Cotton",
    defaultColorHex: "#e7e5e4",
    metalness: 0,
    roughness: 0.9,
    uvScale: 1,
    status: "active" as const,
  },
] as const;

const TEXTURE_BASE_KEY = `garments/${SEED_MODEL.slug}/${SEED_MODEL.versionLabel}`;

/** Normalised texture rows; each key points at the expected public catalogue upload path. */
export const SEED_TEXTURES = [
  {
    materialSlug: "cotton-jersey",
    type: "base_color" as const,
    storageKey: `${TEXTURE_BASE_KEY}/textures/cotton-jersey-basecolor.png`,
    format: "png",
  },
  {
    materialSlug: "cotton-jersey",
    type: "normal" as const,
    storageKey: `${TEXTURE_BASE_KEY}/textures/cotton-jersey-normal.png`,
    format: "png",
  },
  {
    materialSlug: "cotton-jersey",
    type: "roughness" as const,
    storageKey: `${TEXTURE_BASE_KEY}/textures/cotton-jersey-roughness.png`,
    format: "png",
  },
  {
    materialSlug: "cotton-jersey",
    type: "thumbnail" as const,
    storageKey: `${TEXTURE_BASE_KEY}/textures/cotton-jersey-thumbnail.webp`,
    format: "webp",
  },
  {
    materialSlug: "heavyweight-cotton",
    type: "base_color" as const,
    storageKey: `${TEXTURE_BASE_KEY}/textures/heavyweight-cotton-basecolor.png`,
    format: "png",
  },
] as const;

export const CATALOGUE_ASSET_KEYS = {
  model: `${TEXTURE_BASE_KEY}/model.glb`,
  manifest: `${TEXTURE_BASE_KEY}/manifest.json`,
  thumbnail: `${TEXTURE_BASE_KEY}/thumbnail.webp`,
} as const;
