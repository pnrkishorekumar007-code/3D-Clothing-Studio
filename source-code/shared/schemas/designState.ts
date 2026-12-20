import { z } from "zod";

/** Current design_state JSON schema version. Older versions need migrations before validation. */
export const CURRENT_DESIGN_SCHEMA_VERSION = 1;

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/u, "Use a 6-digit hex colour.");
const uuidSchema = z.uuid("Must be a UUID.");
const finiteCoordinateSchema = z.number().finite().min(-100000).max(100000);
const dimensionSchema = z.number().finite().gt(0).max(100000);

const cameraSchema = z
  .object({
    position: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
    target: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  })
  .strict();

const layerBaseShape = {
  id: uuidSchema,
  name: z.string().trim().min(1).max(120),
  visible: z.boolean(),
  locked: z.boolean(),
  opacity: z.number().finite().min(0).max(1),
  x: finiteCoordinateSchema,
  y: finiteCoordinateSchema,
  width: dimensionSchema,
  height: dimensionSchema,
  rotation: z.number().finite().min(-360).max(360),
  zIndex: z.number().int().min(0).max(100000),
};

const imageLayerSchema = z
  .object({
    ...layerBaseShape,
    type: z.literal("image"),
    assetId: uuidSchema,
    style: z
      .object({
        fit: z.enum(["contain", "cover", "fill"]),
      })
      .strict()
      .optional(),
  })
  .strict();

const textLayerSchema = z
  .object({
    ...layerBaseShape,
    type: z.literal("text"),
    text: z.string().min(1).max(5000),
    style: z
      .object({
        fontFamily: z.string().trim().min(1).max(120),
        fontSizePx: z.number().finite().gt(0).max(4096),
        colorHex: hexColorSchema,
        fontWeight: z.number().int().min(100).max(900),
        italic: z.boolean(),
        align: z.enum(["left", "center", "right"]),
        lineHeight: z.number().finite().min(0.5).max(4),
      })
      .strict(),
  })
  .strict();

const shapeLayerSchema = z
  .object({
    ...layerBaseShape,
    type: z.literal("shape"),
    style: z
      .object({
        fillHex: hexColorSchema.nullable(),
        strokeHex: hexColorSchema.nullable(),
        strokeWidthPx: z.number().finite().min(0).max(512),
      })
      .strict(),
  })
  .strict();

export const designLayerSchema = z.discriminatedUnion("type", [
  imageLayerSchema,
  textLayerSchema,
  shapeLayerSchema,
]);

const panelStateSchema = z
  .object({
    widthPx: z.number().int().min(1).max(16384),
    heightPx: z.number().int().min(1).max(16384),
    layers: z.array(designLayerSchema).max(1000),
  })
  .strict()
  .superRefine((panel, context) => {
    const layerIds = new Set<string>();
    panel.layers.forEach((layer, index) => {
      if (layerIds.has(layer.id)) {
        context.addIssue({
          code: "custom",
          path: ["layers", index, "id"],
          message: "Layer ids must be unique within a panel.",
        });
      }
      layerIds.add(layer.id);
    });
  });

const materialSelectionSchema = z
  .object({
    materialId: uuidSchema,
    colorHex: hexColorSchema,
  })
  .strict();

export const designStateSchema = z
  .object({
    activePanelKey: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/u, "Invalid panel key."),
    materialSelections: z.record(
      z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/u, "Invalid material-slot key."),
      materialSelectionSchema,
    ),
    panels: z
      .record(
        z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/u, "Invalid panel key."),
        panelStateSchema,
      )
      .refine((panels) => Object.keys(panels).length > 0, "At least one panel is required."),
    camera: cameraSchema.optional(),
    notes: z.string().max(5000).optional(),
  })
  .strict()
  .superRefine((state, context) => {
    if (!Object.hasOwn(state.panels, state.activePanelKey)) {
      context.addIssue({
        code: "custom",
        path: ["activePanelKey"],
        message: "Active panel must exist in panels.",
      });
    }
  });

export type DesignLayer = z.infer<typeof designLayerSchema>;
export type DesignState = z.infer<typeof designStateSchema>;

export class UnsupportedDesignSchemaVersionError extends Error {
  constructor(version: number) {
    super(`Unsupported design_state schema version: ${version}`);
    this.name = "UnsupportedDesignSchemaVersionError";
  }
}

export function parseDesignState(
  input: unknown,
  options: { schemaVersion?: number } = {},
): DesignState {
  const schemaVersion = options.schemaVersion ?? CURRENT_DESIGN_SCHEMA_VERSION;
  if (schemaVersion !== CURRENT_DESIGN_SCHEMA_VERSION) {
    throw new UnsupportedDesignSchemaVersionError(schemaVersion);
  }
  return designStateSchema.parse(input);
}
