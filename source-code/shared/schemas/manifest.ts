import { z } from "zod";

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/u, "Use a 6-digit hex colour.");

const unitIntervalSchema = z.number().finite().min(0).max(1);

const uvBoundsSchema = z
  .object({
    origin: z.object({
      x: unitIntervalSchema,
      y: unitIntervalSchema,
    }),
    width: z.number().finite().gt(0).max(1),
    height: z.number().finite().gt(0).max(1),
    rotationDeg: z.number().finite().min(-360).max(360),
    flipX: z.boolean(),
    flipY: z.boolean(),
  })
  .superRefine((bounds, context) => {
    if (bounds.origin.x + bounds.width > 1 + Number.EPSILON) {
      context.addIssue({
        code: "custom",
        path: ["width"],
        message: "UV bounds must stay within 0..1.",
      });
    }
    if (bounds.origin.y + bounds.height > 1 + Number.EPSILON) {
      context.addIssue({
        code: "custom",
        path: ["height"],
        message: "UV bounds must stay within 0..1.",
      });
    }
  });

const panelSchema = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/u, "Invalid panel key."),
  label: z.string().trim().min(1).max(80),
  order: z.number().int().min(0),
  widthPx: z.number().int().min(1).max(16384),
  heightPx: z.number().int().min(1).max(16384),
});

const printAreaSchema = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/u, "Invalid print-area key."),
  panelKey: z.string().min(1).max(64),
  uvBounds: uvBoundsSchema,
  printWidthPx: z.number().int().min(1).max(16384),
  printHeightPx: z.number().int().min(1).max(16384),
  safeMarginPx: z.number().int().min(0).max(4096),
});

const materialSlotSchema = z.object({
  key: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/u, "Invalid material-slot key."),
  label: z.string().trim().min(1).max(80),
  editableColor: z.boolean(),
  defaultMaterialSlug: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{0,79}$/u)
    .nullable(),
  defaultColorHex: hexColorSchema.nullable(),
});

const viewSchema = z.object({
  key: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/u, "Invalid view key."),
  label: z.string().trim().min(1).max(80),
  camera: z.object({
    position: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
    target: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  }),
});

const materialSelectionSchema = z.object({
  materialSlug: z.string().regex(/^[a-z0-9][a-z0-9-]{0,79}$/u),
  colorHex: hexColorSchema,
});

/**
 * Garment manifest contract (Phase 1 draft, validated before seed/publish/use).
 * Print-area UV bounds are declarative data only; real-asset UV correctness is
 * validated in Phase 4 (D8) and must not be assumed from this schema.
 */
export const garmentManifestSchema = z
  .object({
    schemaVersion: z.literal(1),
    panels: z.array(panelSchema).min(1),
    printAreas: z.array(printAreaSchema),
    materialSlots: z.array(materialSlotSchema).min(1),
    views: z.array(viewSchema).min(1),
    defaults: z.object({
      activePanelKey: z.string().min(1).max(64),
      materialSelections: z.record(z.string(), materialSelectionSchema),
    }),
    coordinates: z.object({
      upAxis: z.literal("Y"),
      frontAxis: z.enum(["+Z", "-Z"]),
      unit: z.literal("meter"),
    }),
  })
  .strict()
  .superRefine((manifest, context) => {
    const panelKeys = new Set<string>();
    manifest.panels.forEach((panel, index) => {
      if (panelKeys.has(panel.key)) {
        context.addIssue({
          code: "custom",
          path: ["panels", index, "key"],
          message: "Panel keys must be unique.",
        });
      }
      panelKeys.add(panel.key);
    });

    const printAreaKeys = new Set<string>();
    manifest.printAreas.forEach((printArea, index) => {
      if (printAreaKeys.has(printArea.key)) {
        context.addIssue({
          code: "custom",
          path: ["printAreas", index, "key"],
          message: "Print-area keys must be unique.",
        });
      }
      printAreaKeys.add(printArea.key);
      if (!panelKeys.has(printArea.panelKey)) {
        context.addIssue({
          code: "custom",
          path: ["printAreas", index, "panelKey"],
          message: "Print area must reference a declared panel.",
        });
      }
    });

    const slotKeys = new Set<string>();
    manifest.materialSlots.forEach((slot, index) => {
      if (slotKeys.has(slot.key)) {
        context.addIssue({
          code: "custom",
          path: ["materialSlots", index, "key"],
          message: "Material-slot keys must be unique.",
        });
      }
      slotKeys.add(slot.key);
    });

    if (!panelKeys.has(manifest.defaults.activePanelKey)) {
      context.addIssue({
        code: "custom",
        path: ["defaults", "activePanelKey"],
        message: "Default active panel must reference a declared panel.",
      });
    }
    for (const [slotKey, selection] of Object.entries(manifest.defaults.materialSelections)) {
      if (!slotKeys.has(slotKey)) {
        context.addIssue({
          code: "custom",
          path: ["defaults", "materialSelections", slotKey],
          message: `Default material selection references unknown slot ${slotKey}.`,
        });
      }
      const slot = manifest.materialSlots.find((candidate) => candidate.key === slotKey);
      if (slot && slot.defaultMaterialSlug && selection.materialSlug !== slot.defaultMaterialSlug) {
        context.addIssue({
          code: "custom",
          path: ["defaults", "materialSelections", slotKey, "materialSlug"],
          message: "Default selection material must match the slot default.",
        });
      }
    }
    for (const slot of manifest.materialSlots) {
      if (!manifest.defaults.materialSelections[slot.key]) {
        context.addIssue({
          code: "custom",
          path: ["defaults", "materialSelections", slot.key],
          message: "A default selection is required for every material slot.",
        });
      }
    }

    const viewKeys = new Set<string>();
    manifest.views.forEach((view, index) => {
      if (viewKeys.has(view.key)) {
        context.addIssue({
          code: "custom",
          path: ["views", index, "key"],
          message: "View keys must be unique.",
        });
      }
      viewKeys.add(view.key);
    });
  });

export type GarmentManifest = z.infer<typeof garmentManifestSchema>;

export function parseGarmentManifest(input: unknown): GarmentManifest {
  return garmentManifestSchema.parse(input);
}
