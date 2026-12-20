-- Integrity constraints and append-only enforcement for the approved Phase 3 data model.
-- Prisma schema checks are not expressive enough for these rules; keep them in migrations.

-- users: normalized lowercase email and non-empty display name (max is enforced by VARCHAR(80)).
ALTER TABLE "users"
  ADD CONSTRAINT "users_email_lowercase_check" CHECK ("email" = lower("email") AND length("email") >= 3),
  ADD CONSTRAINT "users_display_name_nonempty_check" CHECK (length(btrim("display_name")) >= 1);

-- sessions: fixed-expiry ordering and lowercase SHA-256 hex token hash only.
ALTER TABLE "sessions"
  ADD CONSTRAINT "sessions_expires_after_created_check" CHECK ("expires_at" > "created_at"),
  ADD CONSTRAINT "sessions_token_hash_hex_check" CHECK ("token_hash" ~ '^[0-9a-f]{64}$');

-- catalogue data sanity checks.
ALTER TABLE "garment_model_versions"
  ADD CONSTRAINT "garment_model_versions_manifest_object_check" CHECK (jsonb_typeof("manifest") = 'object');

ALTER TABLE "materials"
  ADD CONSTRAINT "materials_metalness_range_check" CHECK ("metalness" >= 0 AND "metalness" <= 1),
  ADD CONSTRAINT "materials_roughness_range_check" CHECK ("roughness" >= 0 AND "roughness" <= 1),
  ADD CONSTRAINT "materials_uv_scale_positive_check" CHECK ("uv_scale" > 0),
  ADD CONSTRAINT "materials_color_hex_check" CHECK ("default_color_hex" IS NULL OR "default_color_hex" ~ '^#[0-9a-fA-F]{6}$');

ALTER TABLE "textures"
  ADD CONSTRAINT "textures_dimensions_positive_check" CHECK (("width" IS NULL OR "width" > 0) AND ("height" IS NULL OR "height" > 0));

-- uploaded assets: size is positive and storage key stays in the user's private namespace.
ALTER TABLE "uploaded_assets"
  ADD CONSTRAINT "uploaded_assets_size_positive_check" CHECK ("size_bytes" > 0),
  ADD CONSTRAINT "uploaded_assets_private_key_check" CHECK ("storage_key" LIKE ('users/' || "user_id"::text || '/assets/' || "id"::text || '/%'));

-- projects: trimmed non-empty name.
ALTER TABLE "projects"
  ADD CONSTRAINT "projects_name_nonempty_check" CHECK (length(btrim("name")) >= 1);

-- immutable design configurations.
ALTER TABLE "design_configurations"
  ADD CONSTRAINT "design_configurations_version_positive_check" CHECK ("version" > 0),
  ADD CONSTRAINT "design_configurations_schema_version_positive_check" CHECK ("schema_version" > 0),
  ADD CONSTRAINT "design_configurations_state_object_check" CHECK (jsonb_typeof("design_state") = 'object');

-- exports: P5 source-type provenance and private object key checks.
ALTER TABLE "exports"
  ADD CONSTRAINT "exports_source_type_fields_check" CHECK (
    (
      "source_type" = 'saved'
      AND "design_configuration_id" IS NOT NULL
      AND "design_version" IS NOT NULL
      AND "unsaved_state_id" IS NULL
    )
    OR
    (
      "source_type" = 'unsaved'
      AND "design_configuration_id" IS NULL
      AND "design_version" IS NULL
      AND "unsaved_state_id" IS NOT NULL
    )
  ),
  ADD CONSTRAINT "exports_design_version_positive_check" CHECK ("design_version" IS NULL OR "design_version" > 0),
  ADD CONSTRAINT "exports_size_nonnegative_check" CHECK ("size_bytes" >= 0),
  ADD CONSTRAINT "exports_filename_nonempty_check" CHECK (length(btrim("filename")) >= 1),
  ADD CONSTRAINT "exports_private_key_check" CHECK (
    "storage_key" LIKE (
      'users/' || "user_id"::text || '/exports/' || "project_id"::text || '/' || "id"::text || '/%'
    )
  );

-- P7 rate-limit bucket sanity checks.
ALTER TABLE "internal_rate_limit_buckets"
  ADD CONSTRAINT "internal_rate_limit_buckets_count_nonnegative_check" CHECK ("count" >= 0),
  ADD CONSTRAINT "internal_rate_limit_buckets_subject_hash_hex_check" CHECK ("subject_hash" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "internal_rate_limit_buckets_window_check" CHECK ("expires_at" > "window_start");

-- Append-only tables reject UPDATE and DELETE. TRUNCATE is not a row trigger and is reserved for
-- controlled maintenance/test setup.
CREATE OR REPLACE FUNCTION "prevent_append_only_mutation"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; % is not allowed', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

CREATE TRIGGER "design_configurations_append_only"
BEFORE UPDATE OR DELETE ON "design_configurations"
FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();

CREATE TRIGGER "exports_append_only"
BEFORE UPDATE OR DELETE ON "exports"
FOR EACH ROW EXECUTE FUNCTION "prevent_append_only_mutation"();
