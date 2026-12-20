-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "ThemePreference" AS ENUM ('light', 'dark');

-- CreateEnum
CREATE TYPE "CategoryKind" AS ENUM ('apparel', 'accessory', 'other');

-- CreateEnum
CREATE TYPE "CatalogStatus" AS ENUM ('active', 'hidden');

-- CreateEnum
CREATE TYPE "GarmentStatus" AS ENUM ('draft', 'active', 'archived');

-- CreateEnum
CREATE TYPE "TextureType" AS ENUM ('base_color', 'normal', 'roughness', 'thumbnail', 'other');

-- CreateEnum
CREATE TYPE "AssetKind" AS ENUM ('image', 'logo', 'other');

-- CreateEnum
CREATE TYPE "AssetStatus" AS ENUM ('pending', 'ready', 'failed');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('draft', 'saved', 'archived');

-- CreateEnum
CREATE TYPE "ExportType" AS ENUM ('panel_png', 'snapshot_png', 'spec_pdf');

-- CreateEnum
CREATE TYPE "ExportStatus" AS ENUM ('ready', 'failed');

-- CreateEnum
CREATE TYPE "ExportSourceType" AS ENUM ('saved', 'unsaved');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(320) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "display_name" VARCHAR(80) NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'user',
    "theme_preference" "ThemePreference",
    "email_verified_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_categories" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "kind" "CategoryKind" NOT NULL DEFAULT 'apparel',
    "status" "CatalogStatus" NOT NULL DEFAULT 'active',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "garment_models" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "status" "GarmentStatus" NOT NULL DEFAULT 'draft',
    "thumbnail_asset_key" TEXT,
    "active_version_id" UUID,
    "default_material_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "garment_models_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "garment_model_versions" (
    "id" UUID NOT NULL,
    "garment_model_id" UUID NOT NULL,
    "version_label" VARCHAR(32) NOT NULL,
    "model_asset_key" TEXT NOT NULL,
    "manifest_asset_key" TEXT,
    "manifest" JSONB NOT NULL,
    "polycount" INTEGER,
    "published_at" TIMESTAMPTZ(3),
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "garment_model_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "materials" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "category_id" UUID,
    "default_color_hex" VARCHAR(9),
    "metalness" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "roughness" DOUBLE PRECISION NOT NULL DEFAULT 0.8,
    "uv_scale" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "status" "CatalogStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "materials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "textures" (
    "id" UUID NOT NULL,
    "material_id" UUID NOT NULL,
    "type" "TextureType" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "format" VARCHAR(32) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "textures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_assets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" "AssetKind" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "original_filename" TEXT NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "status" "AssetStatus" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "uploaded_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "projects" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "garment_model_id" UUID NOT NULL,
    "garment_model_version_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "status" "ProjectStatus" NOT NULL DEFAULT 'draft',
    "thumbnail_storage_key" TEXT,
    "current_design_configuration_id" UUID,
    "last_saved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "design_configurations" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "design_state" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "design_configurations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exports" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "type" "ExportType" NOT NULL,
    "panel_key" VARCHAR(64),
    "filename" VARCHAR(255) NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "status" "ExportStatus" NOT NULL DEFAULT 'ready',
    "source_type" "ExportSourceType" NOT NULL,
    "design_configuration_id" UUID,
    "design_version" INTEGER,
    "unsaved_state_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internal_rate_limit_buckets" (
    "id" UUID NOT NULL,
    "scope" VARCHAR(64) NOT NULL,
    "subject_hash" CHAR(64) NOT NULL,
    "window_start" TIMESTAMPTZ(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "internal_rate_limit_buckets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_categories_slug_key" ON "product_categories"("slug");

-- CreateIndex
CREATE INDEX "product_categories_status_sort_order_idx" ON "product_categories"("status", "sort_order");

-- CreateIndex
CREATE INDEX "garment_models_category_id_idx" ON "garment_models"("category_id");

-- CreateIndex
CREATE INDEX "garment_models_status_category_id_idx" ON "garment_models"("status", "category_id");

-- CreateIndex
CREATE INDEX "garment_models_active_version_id_idx" ON "garment_models"("active_version_id");

-- CreateIndex
CREATE INDEX "garment_models_default_material_id_idx" ON "garment_models"("default_material_id");

-- CreateIndex
CREATE UNIQUE INDEX "garment_models_category_id_slug_key" ON "garment_models"("category_id", "slug");

-- CreateIndex
CREATE INDEX "garment_model_versions_garment_model_id_idx" ON "garment_model_versions"("garment_model_id");

-- CreateIndex
CREATE INDEX "garment_model_versions_is_active_idx" ON "garment_model_versions"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "garment_model_versions_model_version_key" ON "garment_model_versions"("garment_model_id", "version_label");

-- CreateIndex
CREATE UNIQUE INDEX "materials_slug_key" ON "materials"("slug");

-- CreateIndex
CREATE INDEX "materials_category_id_idx" ON "materials"("category_id");

-- CreateIndex
CREATE INDEX "materials_status_idx" ON "materials"("status");

-- CreateIndex
CREATE INDEX "textures_material_id_idx" ON "textures"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX "uploaded_assets_storage_key_key" ON "uploaded_assets"("storage_key");

-- CreateIndex
CREATE INDEX "uploaded_assets_user_id_created_at_idx" ON "uploaded_assets"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "uploaded_assets_user_id_status_idx" ON "uploaded_assets"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "projects_current_design_configuration_id_key" ON "projects"("current_design_configuration_id");

-- CreateIndex
CREATE INDEX "projects_user_id_updated_at_idx" ON "projects"("user_id", "updated_at" DESC);

-- CreateIndex
CREATE INDEX "projects_garment_model_id_idx" ON "projects"("garment_model_id");

-- CreateIndex
CREATE INDEX "projects_garment_model_version_id_idx" ON "projects"("garment_model_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "design_configurations_project_id_version_key" ON "design_configurations"("project_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "design_configurations_id_version_key" ON "design_configurations"("id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "exports_storage_key_key" ON "exports"("storage_key");

-- CreateIndex
CREATE INDEX "exports_project_id_created_at_idx" ON "exports"("project_id", "created_at");

-- CreateIndex
CREATE INDEX "exports_user_id_idx" ON "exports"("user_id");

-- CreateIndex
CREATE INDEX "exports_design_configuration_idx" ON "exports"("design_configuration_id", "design_version");

-- CreateIndex
CREATE INDEX "internal_rate_limit_buckets_expires_at_idx" ON "internal_rate_limit_buckets"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "internal_rate_limit_buckets_bucket_key" ON "internal_rate_limit_buckets"("scope", "subject_hash", "window_start");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "garment_models" ADD CONSTRAINT "garment_models_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "garment_models" ADD CONSTRAINT "garment_models_active_version_id_fkey" FOREIGN KEY ("active_version_id") REFERENCES "garment_model_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "garment_models" ADD CONSTRAINT "garment_models_default_material_id_fkey" FOREIGN KEY ("default_material_id") REFERENCES "materials"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "garment_model_versions" ADD CONSTRAINT "garment_model_versions_garment_model_id_fkey" FOREIGN KEY ("garment_model_id") REFERENCES "garment_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "materials" ADD CONSTRAINT "materials_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "product_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "textures" ADD CONSTRAINT "textures_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_assets" ADD CONSTRAINT "uploaded_assets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_garment_model_id_fkey" FOREIGN KEY ("garment_model_id") REFERENCES "garment_models"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_garment_model_version_id_fkey" FOREIGN KEY ("garment_model_version_id") REFERENCES "garment_model_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_current_design_configuration_id_fkey" FOREIGN KEY ("current_design_configuration_id") REFERENCES "design_configurations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "design_configurations" ADD CONSTRAINT "design_configurations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exports" ADD CONSTRAINT "exports_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exports" ADD CONSTRAINT "exports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exports" ADD CONSTRAINT "exports_design_configuration_id_design_version_fkey" FOREIGN KEY ("design_configuration_id", "design_version") REFERENCES "design_configurations"("id", "version") ON DELETE RESTRICT ON UPDATE CASCADE;

