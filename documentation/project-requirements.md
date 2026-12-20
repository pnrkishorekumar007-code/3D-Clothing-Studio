# 3D-Clothing-Studio — Product Requirements Document (PRD)

| Field | Value |
| --- | --- |
| Document title | 3D-Clothing-Studio — Product Requirements Document |
| Document status | Draft v1.5 — Phase 2 UI/UX Specification and approved Phase 3 Technical Plan recorded: P1–P9, D4 validation outcome (custom database-backed sessions), session-revocation amendment, API additions, and CSRF/retention clarifications (see Section 16 and Appendix B) |
| Date | 2026-12-19 |
| Project stage | Pre-development (folder structure created, no application code yet) |
| Document owner | Project founder |
| Primary AI coding agent | OpenCode |
| Additional AI assistant | Claude (planning, review, problem-solving) |
| Master reference for | Architecture, scope, roadmap, and AI-assisted development decisions |

> **How to read this document**
> This PRD describes what the platform **must become**. Nothing in this document is implemented yet. Every roadmap feature has one scope classification: **MVP** (required for the first working version), **MVP-stretch** (not required for the first working version; attempted only after the core MVP is stable, with password reset still required before public launch), **Post-MVP** (scheduled after MVP in the existing roadmap, Phases 7–9 and beyond), **Future** (long-term / exploratory; not scheduled), or **Out of scope** (explicitly not planned for the current horizon). Email verification is the sole founder-deferred item: it has no committed phase and is not classified as MVP, MVP-stretch, Post-MVP or Future (Section 16.11.5). See Appendix B for the full legend. If a later decision conflicts with this document, update this document first, then the code.

---

# Project Vision

Build a professional, AI-assisted, multi-purpose 3D product design platform.

The platform will initially focus on clothing design, including:
- T-shirts
- Shirts
- Hoodies
- Jeans
- Cargo pants
- Joggers

Future expansion must support:
- Shoes and sneakers
- Caps
- Bags and backpacks
- Other customizable products and accessories

Architecture requirements:
- Design the system to support multiple product categories.
- Each product should support its own 3D model, materials, textures and customization options.
- Keep the architecture modular and expandable.
- Do not implement future product categories yet.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Project Vision and Product Categories](#2-project-vision-and-product-categories)
3. [Core Features and Functionalities](#3-core-features-and-functionalities)
4. [User Workflow](#4-user-workflow)
5. [2D Design Editor Requirements](#5-2d-design-editor-requirements)
6. [3D Design Editor Requirements](#6-3d-design-editor-requirements)
7. [Technology Stack](#7-technology-stack)
8. [System Architecture](#8-system-architecture)
   - [8.9 Data Flows](#89-data-flows)
   - [8.10 Proposed Module Structure](#810-proposed-module-structure)
   - [8.11 Approved Architecture vs Validation Tasks](#811-approved-architecture-vs-validation-tasks)
9. [Database Requirements](#9-database-requirements)
10. [AI-Assisted Development Strategy](#10-ai-assisted-development-strategy)
11. [Development Roadmap](#11-development-roadmap)
12. [MVP Requirements](#12-mvp-requirements)
13. [Non-Functional Requirements](#13-non-functional-requirements)
14. [Future Enhancements](#14-future-enhancements)
15. [Risks and Technical Challenges](#15-risks-and-technical-challenges)
16. [Phase 2 UI/UX Specification](#16-phase-2-uiux-specification)
17. [Appendix A — Glossary](#appendix-a--glossary)
18. [Appendix B — Requirement Status Legend, Decision Register and Change Log](#appendix-b--requirement-status-legend-decision-register-and-change-log)

---

## 1. Project Overview

### 1.1 Project Introduction

**3D-Clothing-Studio** is a browser-based, multi-purpose 3D product design platform. Users start from a catalogue of realistic 3D garment models, apply artwork, text, colours, fabrics and textures, inspect their design from every angle in a live 3D preview, and save or export the result.

The first product focus is **custom apparel** (T-shirts, shirts, hoodies, jeans, cargo pants, joggers). The architecture is deliberately designed so that future categories (footwear, caps, bags, and other customizable products) can be added as **data and asset packs**, not as a rewrite.

This is a completely new, independent project. It does not reuse any branding, copy, code or proprietary content from existing tools. BlankBuilder is used only as a high-level **functional reference** for what a garment-customization experience typically includes.

### 1.2 Main Purpose

Provide a single, reliable workspace where an individual, a print-on-demand seller, or a small apparel business can:

1. Choose a product and a specific garment model.
2. Create or upload artwork in a 2D editor.
3. See the design mapped onto the garment in a real-time 3D view.
4. Change colours, fabrics and textures and review the result realistically.
5. Save multiple design projects and export them for quoting, sampling or production discussion.

### 1.3 Vision

> Become a dependable, extensible 3D product customization platform where any supported product type can be configured through the same design workflow, and where what the user sees in 3D accurately reflects what will be produced.

### 1.4 Objectives

| # | Objective | Measure of success |
| --- | --- | --- |
| O1 | Give users an intuitive garment customization experience | A new user can register, design a T-shirt and save the project without help |
| O2 | Provide an accurate live 3D preview | 2D artwork changes appear on the 3D garment within a noticeable but short delay (target: under 1 second in typical conditions) |
| O3 | Keep the 3D experience smooth in common browsers | Interactive frame rate stays usable on mid-range laptops and modern phones (see Section 13) |
| O4 | Support multiple categories through data, not rewrites | Adding a new garment category requires configuration and assets, not new core editor code |
| O5 | Protect user work | Saved projects are never silently lost; every design state can be reproduced from stored data |
| O6 | Keep the project beginner-friendly to extend with AI agents | Clear documentation, conventions and modular code so OpenCode/Claude can make safe changes |

### 1.5 Problems the Platform Solves

| Problem today | How 3D-Clothing-Studio addresses it |
| --- | --- |
| Flat mockups hide how prints wrap around seams, collars, sleeves and backs | Live 3D preview on a real garment model with artwork mapped to defined print areas |
| Customers must guess colours and fabrics from swatches on a flat screen | Material and colour changes rendered on the 3D model under consistent lighting |
| Design work is scattered across image editors, mockup generators and messaging threads | One project saves the 2D artwork layout, colours, materials and the chosen garment together |
| Generic tools are built for only one product type | Category-driven architecture with a shared editor and per-garment print areas |
| Sellers need quick visual confirmation before ordering samples | View, rotate, zoom, save and export the design for review |

### 1.6 Target Users

| User type | Description | Primary needs |
| --- | --- | --- |
| Individual creator / hobbyist | Wants a custom T-shirt or hoodie for themselves or a small group | Simple editor, instant visual preview, quick export |
| Print-on-demand seller | Runs a small online store | Reusable templates, consistent print areas, multiple saved projects |
| Apparel brand / designer | Develops collections and needs visual alignment before sampling | Colour and fabric exploration, outfit-level previews (later phases), design history |
| Merchandise / event organizer | Bulk custom T-shirts for teams, events, colleges | Clear front/back placement, text tools, easy sharing of a finished design |
| Platform administrator (internal) | Maintains catalogue, garment models, materials | An admin interface to publish and version assets |

### 1.7 Expected User Experience

- **Fast to first success:** a visitor can explore the product catalogue; a registered user reaches a working 3D viewer in a few clicks.
- **Design-first layout:** the editor is a focused workspace — canvas and tools on the left/main area, live 3D preview always visible (side-by-side on desktop, toggleable tabs on smaller screens).
- **Clear feedback:** loading states while 3D models and textures load, visible selection state in layers, undo/redo support for 2D edits, helpful error messages when an upload is rejected.
- **Honest preview:** the platform labels the 3D view as a visual preview. It does not promise photorealistic cloth physics or manufacturing-exact simulation in the MVP.
- **No dead ends:** users can save at any time; exported output is clearly named and downloadable.

---

## 2. Project Vision and Product Categories

### 2.1 Category Strategy

Product categories are **data**, not hard-coded pages. Each category groups one or more **garment models** (individual 3D assets with their own print areas, materials and default views). The editor reads the selected model's configuration and adapts itself to that model's panels, print areas and material slots.

### 2.2 Initial Clothing Categories (roadmap status by phase)

| Category | Status | Notes |
| --- | --- | --- |
| T-shirts | **MVP** (first garment) | Short-sleeve crew-neck tee; front and back print areas; sleeve print area if the asset provides UV islands for it |
| Hoodies | **Post-MVP** (Phase 8) | Front, back, sleeve and optional hood/pocket awareness; heavier fabric defaults |
| Shirts | **Post-MVP** (Phase 8) | Collar and button placket considerations; chest print area |
| Jeans | **Post-MVP** (Phase 7) | Colour/wash and fabric focus; leg and back-pocket areas; later print areas optional |
| Cargo pants | **Post-MVP** (Phase 7) | Pocket detail awareness; colour/fabric customization primary |
| Joggers | **Post-MVP** (Phase 7) | Waistband, cuff and leg areas; colour/fabric customization primary |

> **Scope note:** Pants-type garments emphasize colour, fabric and trim customization more than large artwork prints. The 2D editor still works for them wherever the garment asset defines printable panels.

### 2.3 Future Categories

| Category | Target phase | Notes |
| --- | --- | --- |
| Shoes and sneakers | Future | Multiple material parts (upper, sole, laces, lining); complex UV layouts |
| Caps | Future | Curved front panel; limited print area; adjustable closure |
| Bags and backpacks | Future | Fabric panels, zips, straps; print on selected panels |
| Other customizable products (mugs, cushions, etc.) | Future | Only if the product maps cleanly onto the "model + print areas + material slots" data model |

### 2.4 Architecture Required to Support Future Categories

1. **Generic product model.** Database entities and APIs must be expressed in product-neutral terms: `product_category`, `garment_model`, `print_area`, `material_slot`, `texture`.
2. **Config-driven editor.** The 3D and 2D editors must never contain category-specific branches such as `if (category === 'tshirt')`. Behaviour is driven by each model's definition JSON (panels, UV regions, material slots, camera presets, default material).
3. **Asset pipeline standard.** Every new category must follow the same 3D asset specification (glTF/GLB naming, scale, origin, UV conventions, LOD levels) documented in Section 8.4.
4. **Separate 3D asset packs per category** so large categories are not downloaded to users who do not use them.
5. **Taxonomy ready for non-apparel:** category table has optional attributes for apparel-specific properties (size system, gender fit) so future product types can omit them cleanly.

---

## 3. Core Features and Functionalities

Legend: **MVP** = required in the first working version; **MVP-stretch** = optional after the core MVP is stable (password reset remains required before public launch); **Post-MVP** = scheduled after MVP in the roadmap (Phases 7–9 and beyond); **Future** = long-term, not scheduled; **Out of scope** = explicitly not planned for the current horizon.

### 3.1 User Registration and Login — MVP

- Email + password registration and login as the baseline method.
- **Separate secure registration flow (Approved — D4/P3):** registration is a dedicated server-side flow: `POST /api/v1/auth/register` → route handler validates with Zod → `server/auth` registration service checks email uniqueness, hashes the password with an approved adaptive algorithm and creates the `users` row through the server service layer (Prisma). The password is never stored or logged in plain text; the response is generic and rate-limited. Registration does not rely on an authentication library for account creation and does not create a session.
- **Custom database-backed sessions (Approved — P3, resolving provisional D4):** login is handled by `POST /api/v1/auth/login` (current Auth.js Credentials is not used because its documented constraints do not match the required database-backed hashed sessions — Section 8.7). After successful registration, the user signs in through the approved custom login flow or is sent to `/login` with a success notice; both lead to `/dashboard` (or a validated same-origin `next` path).
- Passwords are stored only as strong salted adaptive hashes (Argon2id after actual Vercel runtime verification, or bcrypt with strong cost as the approved fallback if Argon2id fails verification — P3; never plain text).
- Session handling through secure, `HttpOnly` cookies backed by `sessions` rows that store only the SHA-256 hash of a 256-bit high-entropy opaque session token (`token_hash` unique); fixed seven-day absolute lifetime with no sliding renewal, explicit `revoked_at` revocation, and session rotation on login and password change (Section 8.7).
- Password reset is **MVP-stretch** and must ship before public launch (Section 16.9.4); when implemented it must revoke all existing sessions for the user. Email verification UI and flow are deferred to a later authentication/email phase (founder decision Q3, Section 16.1); they are not MVP or MVP-stretch and have no committed delivery phase.
- OAuth social login (Google, etc.) is Post-MVP.
- Guest browsing of public pages/catalogue is allowed; saving projects requires an account.

### 3.2 User Dashboard — MVP

- List of the user's projects with thumbnail, garment type, last-updated time and status.
- Actions: open project, rename, duplicate, delete (with confirmation), create new project.
- Project details and export history appear in the dashboard's Details & exports drawer; no separate project-detail route (founder decision Q4, Section 16.1).
- Account settings: display name, read-only email, password change, Light/Dark theme preference, logout.
- Storage/usage summary (number of projects, uploaded assets) as a simple count.

### 3.3 Product and Garment Library — MVP

- Browsing by category, with preview thumbnail for each garment model.
- Each garment model's selection detail shows available colours/materials and the views supported (front, back, side) within `/catalog/[categorySlug]` (no separate model-detail route; Section 16.3).
- **Catalogue management in MVP (Approved — Decision D14):** categories, garment models/versions, materials and textures are managed with **seed scripts** (Prisma migrations/seed) and an **asset-upload script** that uploads reviewed GLB/manifest/texture files to the published public catalogue R2 bucket (P2). A full admin UI remains **Post-MVP** and outside the MVP.
- Category and model visibility flags (active/draft/archived) so incomplete assets are never shown to users.

### 3.4 2D Design Editor — MVP

- Interactive canvas for each editable panel (front, back, and other panels defined by the garment).
- Add artwork elements: uploaded images, text, simple shapes.
- Move, resize, rotate, reorder and delete elements.
- Layer list with reorder, duplicate, hide/show and lock (layer rename is Post-MVP per Section 3.10; duplicate per Section 5.6).
- Undo/redo history for canvas operations.
- Canvas boundaries enforce print areas, with optional safe-margin guides.

### 3.5 Interactive 3D Editor — MVP

- Load the selected garment GLB model in the browser.
- Orbit/rotate around the garment, zoom, and reset view.
- Preset views: front, back, left, right (and top where useful).
- Real-time display of the 2D artwork on the garment's printable areas.
- Studio-style lighting with soft shadows suitable for a product preview.

### 3.6 Colour Customization — MVP

- Change base colour for designated material slots of the garment (e.g., body, sleeves/trim if separately defined).
- Curated colour palettes per garment plus custom colour picker (hex).
- Colour selection changes appear immediately in 3D and are persisted with the project.

### 3.7 Fabric and Texture Customization — MVP (basic), Post-MVP (broad)

- **MVP:** choose from a small set of built-in fabric textures/materials per category (for example: cotton jersey, heavy cotton/fleece for hoodies, denim base for jeans), applied via tiling textures and material parameters (roughness, optional normal map).
- **Post-MVP:** fabric tinting combined with pattern textures, more fabrics, texture scale control, and fabric-specific preview modes.

### 3.8 Image and Logo Upload — MVP

- Upload PNG, JPEG and WebP in baseline MVP. SVG upload is MVP-stretch and enabled only after robust sanitisation and validation (Section 12.2).
- Maximum file size and dimension limits enforced on both client and server: initial baseline caps are **10 MB per image and 4096×4096 px**, configurable (P8; Section 8.5).
- Uploaded images are stored as user assets and can be reused across projects.
- Clear rejection messages for unsupported or oversized files.

### 3.9 Text Customization — MVP

- Add text, choose font from a curated web-safe/licensed set, adjust size, colour, alignment, and basic styling (bold/italic). Letter spacing and text stroke are excluded from baseline MVP; both are optional MVP-stretch items subject to implementation feasibility (Section 12.2).
- Text is rendered into the artwork on the canvas and synchronized to 3D.
- Custom font upload is Future.

### 3.10 Design Layers — MVP

- Elements on a panel are organised as layers (images, text, shapes, and optional background/base colour overlay).
- Support add, select, reorder, hide/show, lock, rename (Post-MVP), delete.
- Layer state is included in the saved project.

### 3.11 Front, Back and Side Views — MVP

- **Print areas / 2D panels:** front and back are MVP. Additional panels (e.g., sleeves) are supported by the data model whenever the garment asset defines them.
- **3D views:** front, back and side camera presets are MVP.
- True side-panel *printing* is not assumed for the MVP unless a garment asset provides those panels.

### 3.12 Zoom and Rotation — MVP

- 3D: mouse-drag/touch rotation, scroll/pinch zoom, bounded so the camera cannot pass through the garment or zoom out indefinitely.
- 2D: canvas zoom (fit, zoom in/out) is useful and included at a basic level.

### 3.13 Save and Manage Projects — MVP

- Save project state (garment model, colours, materials, panel layouts with layers and transforms, preview thumbnail).
- **Manual Save only in MVP (Approved — Decision D12):** an explicit Save action persists the project; leaving the editor with unsaved changes shows a confirmation warning. **Autosave is not implemented in the MVP** and remains Post-MVP.
- Project thumbnail: generated from a 3D snapshot on save, with a **panel-preview fallback** when 3D rendering is unavailable or fails (Approved — Decision D11).
- Project list in dashboard; duplicate and delete supported.

### 3.14 Export and Download Options — MVP

| Export | Status | Description |
| --- | --- | --- |
| Transparent PNG of 2D artwork per panel | **MVP** | Print-ready artwork for the selected panel at defined print resolution |
| 3D preview screenshot (PNG) | **MVP** | Snapshot of the current 3D view |
| Design specification PDF (colours, materials, print areas, notes) | **MVP** | Summary sheet for sampling/communication |
| 3D model export with design (GLB) | Post-MVP | Requires a reliable pipeline for baking designs into textures |
| Production files (CMYK, DPI checks, tech packs, sewing patterns) | **Future** | Professional production exports (Section 14) |

> The platform does not claim to produce factory-certified or production-certified files, and 3D assets/exports are not production-certified in the MVP. Exports are clearly labelled as design files and previews.

- **Export handling in MVP (Approved — Decision D10):** exports (panel PNG, 3D snapshot, spec PDF) are generated **in the browser**, uploaded to the **private user R2 bucket** under `users/{userId}/exports/{projectId}/{exportId}/{safeFilename}` via presigned upload, and recorded in PostgreSQL (`exports` metadata table) with a short-lived signed download URL. Export files are never served from a public URL.
- Export downloads require a signed-in owner; signed download URLs are short-lived and can be regenerated from project export history.
- Export metadata records whether the file was generated from the **saved version** or from **current unsaved edits**, together with the relevant saved design configuration/version or unsaved-state identifier (Section 16.5.8; Section 9.2).

---

## 4. User Workflow

### 4.1 Primary End-to-End Workflow

```
[1] User registration / login
        │
        ▼
[2] Dashboard (projects list, "New Project")
        │
        ▼
[3] Select product category (T-shirts, Hoodies, Shirts, Jeans, ...)
        │
        ▼
[4] Select garment model (specific tee with thumbnail, colours, views)
        │
        ▼
[5] Open design editor (2D panels + live 3D preview side by side)
        │
        ▼
[6] Customize in 2D (upload images, add text, position, layers, front/back panels)
        │
        ▼  (live sync)
[7] View live 3D preview (rotate, zoom, switch views, verify placement)
        │
        ▼
[8] Customize materials and colours (base colour, fabric/texture per slot)
        │
        ▼
[9] Save project (name it, appears in dashboard)
        │
        ▼
[10] Export final design (panel PNG, 3D snapshot, spec PDF)
```

### 4.2 Workflow Details

| Step | Actor | System behaviour | Acceptance signals |
| --- | --- | --- | --- |
| 1 Registration | User | Dedicated registration endpoint validates input and creates the account through `server/auth`; after success the user signs in through the approved custom database-session login flow (`POST /api/v1/auth/login`) or is sent to `/login` | User lands on dashboard (or login page followed by dashboard); no plaintext password stored; registration itself creates no session |
| 2 Dashboard | User | Lists projects, create button | Empty state explained clearly |
| 3 Category | User | Shows active categories from database | Only categories with at least one active model are shown |
| 4 Garment model | User | Shows active models in category, loads model metadata | Model details (views, colour slots) shown |
| 5 Editor | System | Creates new project draft, loads 3D asset and panel definitions | Progress indicator during asset load; editor usable when ready |
| 6 2D customization | User | Manipulates layers on active panel | Undo/redo works; layer list reflects state |
| 7 3D preview | User | Sees artwork mapped onto garment; rotates/zooms | Changes appear without manual refresh |
| 8 Colours/materials | User | Selects colour/fabric per slot | 3D updates immediately |
| 9 Save | User | Validates project state and stores it on explicit manual Save; leaving with unsaved changes triggers a warning (no autosave in MVP) | Confirmation shown; project and thumbnail visible in dashboard |
| 10 Export | User | Browser generates requested files, uploads them to private R2 storage, metadata (including saved/unsaved source) is recorded, and a signed download link is provided | Downloads work; files are not publicly accessible; filenames are descriptive (e.g., `my-tee-panel-front.png`); labelled as design files/previews, not production-certified |

### 4.3 Error and Recovery Paths

- **3D asset fails to load:** show a non-blocking error with retry; 2D editing and saving still work.
- **Upload rejected:** show reasons (type/size/dimensions) and keep the current design unchanged.
- **Session expiry while editing:** local unsaved state is retained in the browser and the user is prompted to sign in again before saving.
- **Concurrent edits in two tabs:** last save wins in MVP; conflict warnings are Post-MVP.
- **Closing the editor with unsaved changes:** browser confirmation warning (manual Save only; autosave is not implemented in MVP).

---

## 5. 2D Design Editor Requirements

### 5.1 Canvas System

- One canvas per **panel** defined by the garment (at minimum: front, back).
- Each panel has a known pixel coordinate space derived from the garment asset's defined print area (width × height in pixels at a reference DPI) and a matching 3D texture region.
- Canvas renders at a constrained screen size but exports at print resolution; a scale factor maps editor units to print pixels.
- Background is transparent by default; the garment colour comes from the 3D material, not from the canvas background (optional overlaid shirt outline as a non-exported guide).
- Canvas responsiveness: re-fits on window resize while preserving artwork coordinates.

### 5.2 Artwork Positioning

- Exact position (x, y), size (width, height), rotation and opacity for each element in panel coordinates.
- Constraints to keep artwork inside the printable area; a visual warning when an element extends beyond the print area or crosses a seam boundary.
- Snapping/alignment guides are Post-MVP.

### 5.3 Text Tools — MVP

- Create and edit text content in place.
- Font family (curated list bundled or loaded from the app), font size, colour, bold/italic, alignment (left/center/right), line height basics.
- Letter spacing and text stroke/outline are not baseline MVP; both are optional MVP-stretch items subject to implementation feasibility (Section 12.2).
- Text always remains editable (stored as text + style, not rasterized-only).

### 5.4 Image Uploads — MVP

- Accept PNG/JPEG/WebP in baseline MVP. SVG upload is MVP-stretch and allowed only after robust sanitisation and validation (Section 12.2).
- Images are added as layers with original aspect ratio preserved by default.
- Client-side preview optimisations allowed, but originals are stored and used for export.
- Upload progress and failure states must be visible.

### 5.5 Resize and Rotate — MVP

- Transform handles on the selected element (corners and edges), rotation handle and numeric inputs for precision.
- Lock aspect ratio toggle for images; free transform for text bounding box.
- Touch input is supported for transform handles and gestures on tablet and other touch-capable editor layouts (Section 16.10.2); numeric inputs and control buttons provide non-gesture alternatives. Mobile remains view-first without layer editing.

### 5.6 Layers — MVP

- Panel-scoped layer stack (top to bottom in UI corresponds to visual stacking).
- Operations: select, reorder (move up/down and drag), show/hide, lock, delete, duplicate.
- Selection syncs between canvas and layer list.

### 5.7 Front and Back Panels — MVP

- Tab/segmented control to switch the active 2D panel between Front, Back and any additional panels provided by the garment.
- Each panel has its own independent layer stack.
- Switching panels updates the 3D camera to the corresponding view (optional convenience) without resetting user rotation unexpectedly.

### 5.8 Pattern Editing (Future Advanced Feature)

- Editing actual garment **sewing patterns** (individual pattern pieces, seams, dart/pleat adjustments, custom panels) is a Future advanced feature and is **out of scope** for the MVP and Post-MVP.
- The data model should not block it: garment assets and panel definitions are versioned so a future pattern module can attach to garments separately.

### 5.9 Editor Technical Notes (Outline)

- Rendering engine: **Fabric.js** is the preferred choice, **provisional** until a small prototype validation in Phase 2/3 succeeds (Decision D1; comparison in Section 7.3). Konva.js is the documented fallback only if the prototype reveals blocking issues.
- Artwork state is stored as structured JSON (elements with type, transform, style, asset reference, z-order) and is validated with **Zod** (Approved — Decision D13). Pixel output is **derived** from this state.
- Parsing/rendering of export pixels happens on the client for MVP; server-side rendering may be added later if consistency issues appear. Exports are design files/previews, not production-certified outputs.
- Undo/redo via a bounded command history per panel (e.g., a fixed number of steps).
- The editor's persisted design state uses **Zustand** via `editor-core` (Approved — Decision D7); 3D transient state (camera, hover, in-progress GPU textures) stays outside the persisted store.

---

## 6. 3D Design Editor Requirements

### 6.1 3D Model Loading

- Load garment models from object storage via URL, in GLB format (binary glTF) preferred for web delivery.
- Use progressive loading: show a loading indicator with progress; render the editor shell immediately.
- Models should include or allow the app to apply **compressed geometry** (Draco or Meshopt) and **KTX2/Basis compressed textures** to reduce download size (introduced from Phase 4 as an asset-pipeline requirement).
- Only load the active garment model, not the entire catalogue.

### 6.2 GLB / glTF Support

- glTF 2.0 is the canonical 3D interchange format; GLB (single binary file) is the delivery format.
- Every garment model must follow the asset specification in Section 8.4: consistent units and scale, origin at garment center/base, named meshes and material slots, defined UV layout, and a manifest describing print areas.
- Sidecar configuration (JSON manifest) links the GLB to print area definitions and default materials.

### 6.3 Camera Controls — MVP

- Orbit (rotate around the garment), zoom (bounded), pan (optional and limited).
- Preset views: front, back, left, right, plus reset.
- Keyboard orbit: when the 3D viewport has focus, arrow keys rotate in small increments; preset views and reset remain available as buttons.
- Optional damping/inertia for a smooth feel; controls disabled during loading.
- Mobile touch gestures: one-finger rotate, pinch zoom (two-finger pan is optional).

### 6.4 Model Rotation — MVP

- Rotation around the garment's vertical axis is the primary interaction.
- Turntable-style slow auto-rotation can be an optional toggle, off by default (Post-MVP polish if time is tight).

### 6.5 Zoom — MVP

- Clamped minimum and maximum camera distance so the garment stays framed and the camera never enters the model.
- Mouse wheel and pinch zoom supported; zoom buttons for accessibility on desktop.

### 6.6 Lighting — MVP

- Studio-like lighting rig: key light + fill light + ambient/hemisphere light, with environment-based reflections for PBR materials.
- Use a pre-bundled, licence-safe HDR/studio environment (or Drei's preset environment equivalents) without external runtime downloads.
- Soft shadows or contact shadow under the garment to ground it in the scene.
- Tone mapping configured for consistent colours (important: clothing colours must look stable across views).

### 6.7 Material Changes — MVP

- Garment materials exported from Blender follow the glTF PBR metallic-roughness model.
- Base colour can be changed per designated material slot.
- Preserve important source textures (e.g., denim weave, fabric normal maps) while tinting.
- Material presets per garment (e.g., "Heather grey", "Washed black") can be stored as data in the garment manifest.

### 6.8 Fabric Textures — MVP (basic), Post-MVP (expanded)

- Fabric look comes from base colour + roughness/normal/weave textures applied to material slots.
- Tiling fabric textures are controlled by UV scale where the model's UVs allow it.
- MVP includes a modest set of built-in fabrics per category. Expanding the fabric library and adding fabric blending controls is Post-MVP.

### 6.9 UV Mapping

- Artwork is mapped to the garment using dedicated UV regions ("print areas") that are separate from or carefully aligned with the base garment UVs.
- **Approved architecture direction (Decision D8):** each garment asset defines **dedicated print-area UV islands** declared in its manifest, so panel artwork maps predictably to its own texture region (e.g., a distinct chest rectangle for the front print area) instead of floating decal meshes.
- **Validation pending implementation task (Phase 4):** the UV-island approach is approved architecturally, but its correctness is **not yet proven**. It must be validated in Phase 4 using a **real T-shirt GLB and print test textures** (grid/arrow/text patterns) checked in the 3D viewer and through the full 2D→3D pipeline for orientation, flipping, scale, stretch and seam placement. If validation fails, the issue is documented and a revised UV/manifest approach is proposed for approval.
- Shared requirements for every garment asset:
  - Non-overlapping UVs for visible surfaces.
  - Explicitly documented print areas with UV bounds (origin, width, height, rotation/flip) stored in the manifest.
  - Consistent texel density targets for printed areas (sufficient resolution for export).
- Distortion caused by garment curvature is accepted in MVP and noted as a risk (Section 15).

### 6.10 Live 2D-to-3D Design Synchronization — MVP

- **Chosen MVP synchronization model:** the 2D panel state is rendered offscreen to a texture and applied to the corresponding print-area texture slot of the 3D material. Because artwork lives in print-area UV islands declared in the manifest (Decision D8, validation pending Phase 4), the texture maps 1:1 to the garment's printable region.
- Synchronization is **local in the browser** through `editor-core`; no server request is made for each edit. Only the changed panel is re-rendered, and the previous preview texture is disposed to avoid GPU memory leaks. Detailed sequence: Section 8.9.4.
- Updates are scheduled/debounced during drag and committed on interaction end (not on every pointer move), and appear live while transforming elements where performance permits.
- Texture resolution is managed in tiers: editor preview texture (moderate size) and high-resolution texture for export/close-up (Post-MVP upgrade if MVP needs more precision).
- 3D must always reflect the active project's saved/canvas state; a clear "syncing" state is shown if an update is delayed.
- No user artwork is ever baked permanently into the shared garment model file; designs stay as project data. The 3D preview and exports are design previews, not production-certified outputs.

### 6.11 Realistic Garment Preview

- The 3D preview shows: garment shape, base colour, fabric texture response to light, and applied artwork at correct placement.
- **Included in MVP:** PBR materials, studio lighting, soft contact shadow, preset views, clean background.
- **Not included in MVP:** physics-based cloth drape/simulation, wrinkles responding to body pose, sub-surface fabric scattering, or exact manufacturing validation. These are Future features (Section 14). The interface must describe the preview as a visual design preview.

### 6.12 3D Module Outline (technical)

- Renderer: Three.js driven through React Three Fiber, helpers from Drei.
- Scene composition: Canvas → lighting/environment → garment asset component → print-area texture bindings → camera/controls → optional overlays (loading, errors).
- Asset manifests parsed and validated with the shared **Zod** manifest schema (Approved — Decision D13) before use; invalid manifests fail gracefully with a visible error. Manifests are also validated by the catalogue/asset-upload scripts before publishing.
- Transient scene state (camera position, hover, controls damping, texture-render status) is kept in `editor3d` and separate from the persisted Zustand design state in `editor-core` (Approved — Decision D7).
- Rendering budget: medium budgets are the initial target (Section 13.6, Decision D5); final per-model triangle counts, texture sizes, compression settings and print-area resolution standards are locked in Phase 4 after the first T-shirt model is tested, then enforced in asset review.

---

## 7. Technology Stack

### 7.1 Summary Table

| Layer | Recommended technology | Why |
| --- | --- | --- |
| Application shape | **Single Next.js application** with modular architecture — **Approved** (Decision D6) | One deployable app with UI, API route handlers and server services, separated into modules (Section 8.10); simplest structure that keeps modules maintainable and beginner-friendly |
| Frontend framework | **Next.js** (App Router) with **React** and **TypeScript** | Full-stack React framework with server rendering, routing, API routes, strong ecosystem; TypeScript catches integration errors early across a 3D-heavy codebase |
| Styling / UI | **Tailwind CSS** (+ optional accessible component primitives such as shadcn/ui or Radix later) | Fast, consistent, responsive UI; utility classes suit dashboard/editor layouts; small convention overhead for AI agents |
| Editor state management | **Zustand** in `editor-core` — **Approved** (Decision D7) | Minimal-boilerplate store for the serializable design state shared by 2D and 3D editors; transient 3D scene/camera state stays local to `editor3d` |
| Validation / schemas | **Zod** — **Approved** (Decision D13) | Single schema library for API inputs, `design_state` and garment manifests, used on both client and server |
| 3D rendering | **Three.js** via **React Three Fiber (R3F)** | Three.js is the standard WebGL library; R3F integrates it declaratively into React so editor state and 3D scene stay in sync |
| 3D helpers | **Drei** (`@react-three/drei`) | Ready-made, well-tested helpers: `OrbitControls`, environment/lighting helpers, `useGLTF`/`useTexture` loaders, `Bounds`, shadows, `Html`, etc. Avoids reinventing common 3D utilities |
| 3D asset creation | **Blender** (offline authoring tool, not shipped in the app) | Free, industry-used for modelling garments, UV unwrapping, baking textures, exporting GLB; supports scripting to standardize asset preparation |
| 2D canvas | **Fabric.js** — **Provisional** (Decision D1): preferred choice, subject to a small prototype validation in Phase 2/3; Konva.js is the fallback | Mature object-model canvas library providing selection handles, transforms, layering, text and image objects, and serialization to JSON; matches the MVP 2D editor requirements (Section 7.3) |
| Backend runtime | **Node.js** (via Next.js server runtime + route handlers; a separate service only if needed later) | One language across the stack; shares TypeScript types with the frontend |
| Hosting | **Vercel** — **Approved** (Decision D3) | First-class Next.js hosting; static assets and 3D models are delivered via presigned/cloud storage so function request limits are not a bottleneck |
| API style | **REST-style JSON API** through Next.js Route Handlers, with signed upload URLs | Simple, predictable, easy to document and test; signed direct-to-storage uploads avoid routing large files through the app server |
| Database | **Neon PostgreSQL** (managed) — **Approved** (Decision D3) | Relational integrity for users → projects → design configurations; strong JSONB support for flexible design state; Neon provides managed, serverless-friendly pooled connections for Vercel |
| ORM / migrations | **Prisma** — **Approved for MVP** (Decision D2) | Typed database access and versioned schema migrations; schema-first modelling with generated types and strong support for relations and JSONB |
| Authentication | **Custom database-backed sessions in `server/auth`** — **Approved** (P3, resolving provisional D4): 256-bit opaque session token with only its SHA-256 hash stored in `sessions.token_hash`; fixed 7-day expiry; `revoked_at` revocation; session/CSRF cookie controls. Auth.js Credentials was evaluated and **is not used** under the approved fallback. Password hashing: Argon2id after actual Vercel runtime verification, or bcrypt fallback (P3). **Registration remains a separate server-side flow** (`POST /api/v1/auth/register` → `server/auth` service → Prisma). | Matches the approved PRD database-backed session model and keeps authentication logic under our control without depending on an authentication library whose Credentials provider requires JWT sessions; details in Section 8.7 |
| Rate limiting | **Neon-backed database rate limiter** with a small internal non-domain table and environment-configurable thresholds — **Approved** (P7) | No extra vendor for MVP; shared state across serverless instances; DB writes/latency trade-off and Vercel client-IP handling must be verified in Phase 3 |
| Object storage | **Cloudflare R2** — **Approved** (Decision D3), accessed only through an **S3-compatible storage abstraction**, via signed URLs / presigned uploads | Durable, scalable storage for GLB assets, textures, uploads and exports; zero egress fees suit repetitive 3D asset downloads; the S3-compatible adapter keeps the provider replaceable |
| Testing | Vitest (unit), Playwright (end-to-end), React Testing Library (components) | Practical, widely supported test stack for Next.js; catches regressions in editor state and API logic |
| Repository, CI and deployment root | **Git repository at workspace root** with a CI workflow; Vercel project Root Directory **`source-code/`** — **Approved** (P9) | Keeps the workspace docs, assets and single application in one repository; CI validates the app from the same root; Vercel builds the Next.js app located in `source-code/` |

**Approved Phase 3 non-authentication dependency set (P4):** S3-compatible client and presigner packages inside `server/storage` only; a browser PDF library (`pdf-lib` or an equivalent verified browser PDF library); a lightweight image header/dimension parser; `lucide-react`; and build/test/formatting tooling (Vitest, React Testing Library, Playwright, ESLint, Prettier, `tsx`). **No Auth.js package is used** under the approved P3 custom-session approach. **Password hashing is owned exclusively by P3**, not P4. No UI or drag-and-drop library is added initially, and Fabric.js/Konva.js remain governed by D1. Use npm with a committed lockfile; verify current stable versions, runtime compatibility and licences at installation rather than guessing versions in this PRD.

**Approved initial operational limits (P8):** image uploads are capped initially at 10 MB per image and 4096×4096 px; presigned PUT URLs live for 5 minutes; private signed GET URLs (assets, exports, thumbnails and export downloads) live for 10 minutes; session lifetime is a fixed seven-day absolute expiry with no sliding renewal. Upload caps and signed URL TTLs are configurable; rate-limit thresholds are environment-configurable; the seven-day session lifetime is fixed and is not extended by configuration. These are initial limits, not final texture/print budgets (D5).

### 7.2 Frontend — Detailed Rationale

- **Next.js:** provides routing, layouts, server components for public/catalogue pages, route handlers for API endpoints, image optimisation and a single deploy target. Editor screens will be client components because WebGL and canvas are browser-only.
- **React:** component model fits complex editor state (panels, layers, selection, 3D scene graph) and has the largest ecosystem of compatible UI and 3D tooling (R3F ecosystem).
- **TypeScript:** the project combines 2D canvas objects, 3D scene graphs, database records and JSON design state. Strict typing on those boundaries (plus schema validation with Zod or similar at API boundaries) is the cheapest way to prevent subtle bugs.
- **Tailwind CSS:** enables a consistent spacing/colour/typography system and fast responsive layouts. Keep custom design tokens in one place so theme changes are centralized.

### 7.3 2D Editor — Fabric.js vs Konva.js

| Criterion | Fabric.js | Konva.js |
| --- | --- | --- |
| Object model | High-level canvas object model with built-in transforms, selection controls, text editing, serialization (`toJSON`/`loadFromJSON`) | Lower-level scene graph; flexible, but selection handles, transformers, text editing require more assembly (react-konva helps in React) |
| Print/export workflow | Strong export helpers (`toDataURL` with multipliers); good fit for free-form design canvases | Strong rendering and export control; slightly more manual work for editor chrome |
| React integration | Declarative possible via wrapper (`fabric` object lifecycle managed in effects); imperative API | `react-konva` provides idiomatic React components |
| Control over rendering | Preset/custom controls supported; some advanced customisation is less natural | Very fine-grained control, canvas + DOM hybrid layouts |
| Best for | A print-design editor where objects, handles, text editing and serialization are needed quickly | Highly custom interactive canvas applications |

**Decision D1 (Provisional):** **Fabric.js is the preferred 2D engine.** This is not yet final: a **small prototype validation is required during Phase 2/3** before confirmation. The prototype must demonstrate, in React, at least: adding an image with move/resize/rotate transforms, text creation and in-place editing, a reorderable layer list with hide/lock, serialization of panel state to JSON and faithful reload, and export of a panel to transparent PNG.

**Confirmation rule:** if the prototype passes, Fabric.js becomes the confirmed engine (record the confirmation in the Decision Register, Appendix B). If it exposes blocking issues with transform controls, text editing or React lifecycle, switch to **Konva.js** only after documenting the failure and obtaining approval. **Do not adopt both.**

### 7.4 3D — Detailed Rationale

- **Three.js:** the most widely used browser 3D library; supports glTF loading, PBR materials, textures, shadows, camera controls and compressed asset loaders. Any 3D web feature needed by the platform exists here first.
- **React Three Fiber:** renders Three.js scenes as React components, allowing the 2D editor state (active panel, selected colour/fabric, artwork texture) to drive the 3D scene declaratively. Avoids manual sync code and makes AI-assisted changes safer because the scene is expressed in the same component model as the rest of the UI.
- **Drei:** avoids writing boilerplate for controls, loaders, environments, bound-fitting, and common helpers, reducing custom code surface.
- **Blender:** used offline by the team/AI-with-verification to create, clean, UV-unwrap, optimise and export garment GLB models and bake textures. It is not a runtime dependency of the website. Blender's Python scripting can standardise exports (apply transforms, naming, compression settings).

### 7.5 Backend — Detailed Rationale

- **Node.js through Next.js Route Handlers:** sufficient for MVP APIs (auth, projects, assets, catalogue). A separate backend service is unnecessary until there is a concrete scaling or background-processing need (e.g., heavy server-side rendering of export files).
- **Single application and modular architecture (Approved — Decision D6):** one Next.js application contains the UI, Route Handlers and server services. Proposed directory layout: Section 8.10. Features live in `modules/*`; domain logic lives in `server/services/*`; only `server/storage` talks to R2; only `server/auth` reads sessions. Route handlers are thin: authenticate → validate with Zod → delegate to a service → map errors to the standard envelope. No Prisma queries or S3 calls directly in route handlers or UI modules.
- **Hosting (Approved — Decision D3):** the Next.js app and API are hosted on **Vercel**. Binary files never pass through Vercel functions: uploads use presigned URLs directly to Cloudflare R2 and downloads use signed/time-limited URLs. Server-side code must stay within Vercel function limits (request duration, bundle size); any future long-running work moves to a background worker rather than a long-running Vercel function.
- **API architecture:** versioned REST endpoints under `/api/v1/...`, validated input/output schemas, consistent error format, and signed-URL flows for file upload/download. Long-running tasks (future GLB baking, server-side export generation) would use background jobs later — not MVP.
- **Security middleware:** centralized session checks, authorization checks on every owned resource, rate limiting for auth and upload endpoints.
- **Authentication (Approved — P3, resolving provisional D4) and registration:** custom database-backed sessions in `server/auth` are used for login and sessions. Current Auth.js Credentials is not used because its documented constraints require JWT sessions and do not natively provide the PRD's database-backed, hashed-token, revocable sessions (Section 8.7). Registration is implemented separately: `POST /api/v1/auth/register` → Zod validation → `server/auth` registration service creates the `users` row (Prisma) with the approved adaptive password hash (Argon2id after Vercel runtime verification, or bcrypt fallback — P3). Session access stays behind `requireUser()`/ownership guards so route handlers remain independent of session internals.
- **Service responsibilities:** route handlers perform no business logic. `catalogService` (categories/models/manifests), `projectService` (CRUD, ownership, save/load design state, duplicate), `assetService` (presign, registration, private signed read URLs, delete checks), `exportService` (export metadata and signed download URLs) and the auth/registration service each own their rules and tests. API boundary details: Section 8.9.
- **ORM (Approved — Decision D2):** **Prisma** is the MVP ORM; schema and migrations live in the repository and are the only way database changes are applied.

### 7.6 Database — Detailed Rationale

- **PostgreSQL** gives transactions, foreign keys and constraints for relational data (users, projects, catalogue) and `JSONB` for flexible design state (per-panel layer stacks) without losing queryability of key fields.
- **Managed hosting (Approved — Decision D3):** **Neon PostgreSQL** is the database provider for development and production. Use Neon's pooled connection string for Vercel serverless functions (and a direct connection string for migrations). Local development uses a local PostgreSQL instance or container that matches the production major version where practical.
- **ORM (Approved — Decision D2):** **Prisma** is the MVP ORM. Schema changes are applied only through Prisma migrations committed to the repository; no manual production schema edits.

### 7.7 Storage — Detailed Rationale

- **Cloud object storage** is required because 3D models, textures, user uploads and exports are large binary files that should not live in the database or the application server filesystem.
- **Provider (Approved — Decision D3):** **Cloudflare R2** is the approved object storage provider. Cloudflare's zero egress fees are important because garment models and textures are downloaded repeatedly during editor sessions, and R2 exposes an S3-compatible API.
- **S3-compatible abstraction (required):** all application code accesses storage through a single internal storage module (interface: put/get object, create presigned upload/download URL, delete object, public/CDN URL construction) backed by the standard S3 SDK configured for R2. No R2-specific SDK, bucket names or credentials appear in feature modules, so another S3-compatible provider can be substituted by changing configuration and one adapter.
- **Bucket topology (Approved — P2):** **two R2 buckets per environment**, accessed only through the storage adapter:
  - **Public catalogue bucket (custom domain/CDN):** published runtime garment files only, for example `garments/{modelSlug}/{version}/model.glb`, `manifest.json`, `thumbnail.webp` and optimised delivery textures. No user uploads, exports, project thumbnails or `.blend` source files are placed here.
  - **Private user bucket (no public access):** user originals under `users/{userId}/assets/{assetId}/{safeFilename}`, exports under `users/{userId}/exports/{projectId}/{exportId}/{safeFilename}`, and project thumbnails under `users/{userId}/projects/{projectId}/thumbnail.webp`.
  - `.blend` and other editable source files are kept out of the public catalogue bucket in a separate private source archive not served by the application. Presigned PUT URLs are used for uploads; short-lived signed GET URLs are used for private reads/downloads. Bucket names and credentials are known only to `server/storage`.
- **Private user objects (Approved — D9):** user uploads, exports and project thumbnails are **never exposed through public URLs**; reads and downloads use short-lived signed GET URLs issued by the API after authentication and ownership checks.
- **Phase 3 verification (implementation task, not a decision):** configure the public and private R2 buckets per environment, CORS for browser presigned uploads and canvas/3D reads, and environment credentials; confirm the S3 adapter with an upload/download smoke test and verify that a private object is not publicly reachable.

### 7.8 Shared Packages / Monorepo Decision

- **MVP (Approved — Decision D6):** a single Next.js application with well-separated internal modules (`modules/auth`, `modules/catalog`, `modules/projects`, `modules/assets`, `modules/editor-core`, `modules/editor2d`, `modules/editor3d`, `modules/exports`, plus `server/*` and `shared/`). The complete proposed folder layout is in Section 8.10. This is the simplest structure that works.
- If a separate worker/service is needed later (e.g., server-side export rendering), introduce a monorepo then — not before.

---

## 8. System Architecture

### 8.1 High-Level Architecture

```
┌──────────────────────────────── Browser (client) ─────────────────────────────────┐
│  Next.js App Router (React + TypeScript + Tailwind)                               │
│  (public) Landing · Catalogue · Auth          (app) Dashboard · Editor            │
│                                                                                   │
│  modules/auth   modules/catalog   modules/projects   modules/assets               │
│  ─────────────────────────────────────────────────────────────────────────────    │
│  modules/editor-core ── Zustand store (design JSON) · undo/redo · save · APIs     │
│      │                                        │                                   │
│      ▼                                        ▼                                   │
│  modules/editor2d (Fabric.js, provisional)    modules/exports (PNG/snapshot/PDF)  │
│  panel render → offscreen canvas → preview texture                                │
│      │                                                                            │
│      ▼                                                                            │
│  modules/editor3d (Three.js + R3F + Drei)                                         │
│  GLB loader · lights · orbit/zoom · slot · print-area UV texture binding          │
└──────────────┬───────────────────────────────────────────┬────────────────────────┘
               │ HTTPS JSON /api/v1 (session cookie + CSRF) │ presigned PUT / signed GET
               ▼                                           ▼
┌────────────────────────────────────────┐   ┌───────────────────────────────────────┐
│ Next.js API on Vercel (route handlers) │   │ Cloudflare R2 (S3-compatible)         │
│  auth/register → server/auth service   │   │  public catalogue bucket (published)  │
│  custom login/session · catalogue ·    │   │  private user bucket: assets/         │
│  projects · exports · assets · health  │   │  exports/ · project thumbnails/       │
│  server/services → server/storage ─────┼──►│  (only storage adapter uses S3 SDK)   │
│  Zod validation + authz + rate limits  │   └───────────────────────────────────────┘
└───────────────────┬────────────────────┘
                    │ Prisma (pooled connection)
                    ▼
┌────────────────────────────────────────┐
│ Neon PostgreSQL                        │
│ users · sessions · projects ·          │
│ design_configurations · exports ·      │
│ categories · garment_models ·          │
│ versions · materials · textures        │
└────────────────────────────────────────┘
```

- **Single application (Approved — Decision D6):** the browser modules, route handlers and server services live in one Next.js codebase with enforced module boundaries (Section 8.10).
- **Private user data:** user uploads, exports and project thumbnails live in the private R2 user bucket and are reachable only through short-lived signed GET URLs issued by the API after authorization (Approved — D9/P2). Only published, shared garment assets are in the public catalogue bucket.

### 8.2 Frontend Architecture

- **Route groups:**
  - `(public)` — landing, catalogue/model selection (inline model details), auth pages.
  - `(app)` — authenticated dashboard and editor; layout guards session.
- **Approved module boundaries (Decisions D6, D7):**
  - `modules/auth` — auth pages (register/login) and client session helpers; interacts only with `/api/v1/auth/register`, `/api/v1/auth/login`, `/api/v1/auth/logout`, `/api/v1/auth/session` and the `/api/v1/me*` endpoints (custom sessions — P3).
  - `modules/catalog` — category/garment-model browsing, model details and manifest fetching.
  - `modules/projects` — dashboard project list and create/rename/duplicate/delete; save orchestration with `editor-core`.
  - `modules/assets` — upload flow (validate → presign → direct PUT to R2 → register) and asset library UI.
  - `modules/editor-core` — owns the persisted editor state (Zustand store), active panel, undo/redo, save payload and the narrow contracts between `editor2d` and `editor3d`.
  - `modules/editor2d` — canvas engine wrapper (Fabric.js provisional, Decision D1), tools, layer list, panel tabs, offscreen panel rendering/export. Exposes an engine-agnostic interface so the Konva.js fallback changes only this module.
  - `modules/editor3d` — R3F scene, model loader, lighting, camera controls, material slots, print-area texture binding. Owns transient scene/camera state locally.
  - `modules/exports` — browser-side generation of panel PNG, 3D snapshot and spec PDF, plus presigned upload and metadata registration.
  - `shared/` — Zod schemas, TypeScript types, constants, typed API client, UI primitives.
- **Dependency rule:** `app/` → `modules/` → `shared/`; `app/api/` → `server/` → `shared/`. UI modules never import `server/` code; `server/` never imports browser-only modules.
- **State management (Approved — Decision D7):** **Zustand** is the state library for `editor-core`, holding the serializable design state (panels, layers, material selections, active panel). Transient 3D scene and camera state (orbit position, hover, controls damping, in-progress GPU texture state) stays local to `editor3d` and is never written into persisted project state.
- **Save semantics (Approved — Decision D12):** explicit manual Save only; unsaved-changes state lives in `editor-core` and triggers a confirmation warning when leaving the editor. Autosave is not implemented in the MVP.
- **Rendering boundaries:** keep WebGL canvas and 2D canvas isolated in their own client components with `dynamic(..., { ssr: false })` for the 3D canvas to avoid server-rendering WebGL.
- **Error boundaries:** editor wrapped in an error boundary with a recovery option (reload project state from server) so a 3D crash does not take down the whole app.
- **Performance:** next/dynamic for heavy editor modules; lazy-load 3D assets only after model selection; use Next Image for catalogue thumbnails.

### 8.3 Backend Architecture

- **Hosting and platform (Approved — Decision D3):** Next.js app/API on **Vercel**, PostgreSQL on **Neon** (pooled connection from Vercel functions), objects on **Cloudflare R2** through the S3-compatible storage adapter. Presigned URLs are issued by API routes, so file bodies go directly between the browser and R2.
- **API layer (Next.js Route Handlers) — thin boundary only:** parse request → session guard (`server/auth`) → Zod validation (`shared/schemas`) → delegate to a service → map errors to the standard envelope. No Prisma queries or S3 calls in route handlers. Authentication routes are custom `app/api/v1/auth/*` route handlers (P3); there is no Auth.js catch-all route.
- **Approved endpoint list (including P6 additions):**

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public; rate-limited; Origin-checked | Validate registration, create the user through `server/auth` with the approved password hash, and return a generic response without creating a session |
| `POST` | `/api/v1/auth/login` | Public; rate-limited; Origin-checked | Verify credentials, create a new fixed-expiry session row, and set the session and CSRF cookies |
| `POST` | `/api/v1/auth/logout` | Signed in; CSRF-protected; idempotent | Set `revoked_at` on the current session, clear session/CSRF cookies |
| `GET` | `/api/v1/auth/session` | Public with a valid session cookie; `401` when unauthenticated | Return the current user/session summary |
| `GET` | `/api/v1/me` | Signed in; self only | Read profile details and theme preference |
| `PATCH` | `/api/v1/me` | Signed in; self only; CSRF-protected | Update display name only |
| `PATCH` | `/api/v1/me/password` | Signed in; self only; CSRF-protected | Verify current password, update password hash, revoke other sessions, rotate current session and cookies |
| `PATCH` | `/api/v1/me/preferences` | Signed in; self only; CSRF-protected | Update the account-synced Light/Dark theme preference (Q1) |
| `GET` | `/api/v1/categories` | Public | List active categories that have active models |
| `GET` | `/api/v1/categories/:slug/models` | Public | List active models in the category |
| `GET` | `/api/v1/models/:id` | Public | Model metadata, active version, validated manifest and shared catalogue asset URLs |
| `GET` | `/api/v1/projects` | Signed in; owner-scoped | List the user's projects (cursor-paginated) |
| `POST` | `/api/v1/projects` | Signed in; CSRF-protected | Create a project pinned to the active model version and insert its initial default design configuration |
| `GET` | `/api/v1/projects/:id` | Signed in; owner | Load owned project, pinned version, current design state and thumbnail URL |
| `PATCH` | `/api/v1/projects/:id` | Signed in; owner; CSRF-protected | Rename the project or manually Save a new immutable design configuration |
| `DELETE` | `/api/v1/projects/:id` | Signed in; owner; CSRF-protected | Soft-delete the owned project |
| `POST` | `/api/v1/projects/:id/duplicate` | Signed in; owner; CSRF-protected | Duplicate the project and its initial/copied design configuration; exports are not copied |
| `GET` | `/api/v1/projects/:id/exports` | Signed in; owner | List export history metadata with source labels (cursor-paginated) |
| `GET` | `/api/v1/projects/:id/exports/:exportId/download-url` | Signed in; owner | Issue a fresh short-lived signed download URL for one export |
| `POST` | `/api/v1/projects/:id/exports` | Signed in; owner; CSRF-protected | Verify the uploaded object and record export metadata/source, then return a short-lived signed download URL |
| `POST` | `/api/v1/uploads/presign` | Signed in; rate-limited; CSRF-protected | Validate upload metadata and issue a short-lived presigned PUT URL for a private user-bucket key |
| `GET` | `/api/v1/assets` | Signed in; owner | List owned assets with fresh short-lived signed read URLs |
| `POST` | `/api/v1/assets` | Signed in; owner; rate-limited; CSRF-protected | Confirm the uploaded private object exists, validate metadata and mark the asset `ready` |
| `DELETE` | `/api/v1/assets/:id` | Signed in; owner; CSRF-protected | Delete after project-reference checks |
| `GET` | `/api/health` | Public | Deployment health check |

- **Response conventions:** success responses use the approved **`{ data: ... }`** envelope. Paginated list responses use opaque cursor pagination: accept a `cursor` query parameter and return `{ data: [...], nextCursor: string | null }`. Errors keep the standard envelope `{ error: { code, message, details? } }`. No stack traces are returned to clients in production.
- **Auth and CSRF enforcement:** every state-changing cookie-authenticated request requires a valid session-bound CSRF token (Section 8.7); public login/registration receive Origin checks and rate limits. Ownership failures return not-found-style responses so other users' resources are not revealed. Unauthenticated/expired/revoked sessions return `401`.
- **Service layer (responsibilities):** business logic lives in `server/services/*`, separate from HTTP handlers and straightforward to unit-test. Database access goes through Prisma (Approved — Decision D2); object storage access goes through the S3-compatible storage adapter (Decision D3), which is the only code that uses the S3 SDK.
  - `server/auth`: session token hashing/lookup, `requireUser()`, ownership guards, password policy/verification (P3), CSRF helpers, session creation/revocation/rotation and the **registration service** (create user through Prisma with hashed password).
  - `catalogService`: categories, models, active versions, manifest retrieval.
  - `projectService`: project CRUD, ownership checks, duplicate, design-state save/load with `schema_version`.
  - `assetService`: presign requests, asset registration, signed read URLs, list/delete with reference checks.
  - `exportService`: export metadata records, source validation and signed download URLs.
  - `rate limiter` (P7): Neon-backed, environment-configurable limits on registration, login, password change, presign/upload and export registration, using a small internal non-domain table as described in Section 8.7.
- **Validation and errors (Approved — Decision D13):** **Zod** is the single validation library for request bodies/query/params, `design_state` and garment manifests (shared schemas on client and server); no stack traces to clients in production.
- **Authorization:** every project/asset/export query is scoped by the authenticated `user_id`; ownership is checked in the service layer before reads/writes; admin-only operations are gated by role (catalogue management is script-based in the MVP — Decision D14).
- **Catalogue management in MVP (Approved — Decision D14):** seed scripts (Prisma seed) populate categories, garment models/versions, materials and textures; an asset-upload script validates manifests/assets and uploads reviewed GLB/texture files to the public catalogue R2 bucket. No admin UI in the MVP; admin UI remains Post-MVP.

### 8.4 3D Asset Management

**Asset specification (every garment model must satisfy):**

| Requirement | Standard |
| --- | --- |
| Format | glTF 2.0 binary (`.glb`) |
| Geometry | Realistic silhouette; single garment mesh or named sub-meshes; applied transforms; sensible polycount |
| Scale/origin | Metric scale (meters) or explicitly documented unit; origin at garment centre base; consistent orientation (Y-up, facing +Z or documented convention) |
| Names | Meaningful mesh/material names (e.g., `body`, `collar`, `sleeve`, `print_front`) |
| UVs | Non-overlapping visible UVs; **dedicated print-area UV islands** for artwork (Approved architecture — Decision D8; correctness validated in Phase 4 with a real T-shirt GLB and print test textures); no stretched UVs on print areas |
| Materials | glTF PBR metallic-roughness; designated slots for base colour; optional normal/roughness maps |
| Textures | Power-of-two dimensions; KTX2/Basis for delivery where supported; high-res source textures retained in storage |
| Print areas | Defined in a JSON manifest per model: panel key, UV bounds (origin, width, height, rotation/flip) inside the print-area UV island, dimensions in print pixels, safe margin |
| LODs | Optional LOD levels for performance (Post-MVP; budget enforcement from MVP) |
| Manifest | JSON validated against the shared Zod manifest schema (Approved — Decision D13); versioned; declares `panels[]`, `printAreas[]`, `materialSlots[]`, `views[]`, defaults and coordinate conventions |

**Storage layout (Approved — P2; example):**

```
public catalogue bucket (published runtime files only):
  garments/{modelSlug}/{version}/model.glb
  garments/{modelSlug}/{version}/manifest.json
  garments/{modelSlug}/{version}/thumbnail.webp
  garments/{modelSlug}/{version}/textures/fabric_cotton_normal.ktx2
  garments/{modelSlug}/{version}/textures/fabric_cotton_roughness.ktx2

private user bucket (no public access):
  users/{userId}/assets/{assetId}/{safeFilename}
  users/{userId}/exports/{projectId}/{exportId}/{safeFilename}
  users/{userId}/projects/{projectId}/thumbnail.webp

private source archive (not served by the app; not in the public catalogue bucket):
  retained .blend and editable source files
```

- **Versioning:** garments are immutable by content once published; changes create a new version (e.g., `v2`) and update the active version pointer. Projects store the model version used so old projects render consistently.
- **Delivery:** public catalogue assets are served from the public R2 bucket via the custom domain/CDN; user uploads, exports and thumbnails are served only from the private user bucket via short-lived signed GET URLs. `.blend` and source files are never placed in the public catalogue bucket. 3D assets are **not** claimed to be production-certified; each asset requires human verification for quality, UV layout and licensing before publication.
- **Print-area UV islands (Approved architecture — Decision D8; validation pending):** every printed panel maps to a dedicated UV island declared in the manifest rather than a floating decal mesh. The approach is an approved architectural direction; its correctness must be validated in Phase 4 using a real T-shirt GLB and print test textures (orientation, flip, scale, stretch, seams) before it is relied on. Validation is an implementation task, not an open architecture decision.

### 8.5 Image and Texture Management

- **User uploads — private storage (Approved — Decision D9):** originals are stored only in the private R2 user bucket at `users/{userId}/assets/{assetId}/{safeFilename}` and are **never exposed through public URLs**. The API issues short-lived signed GET URLs only after authentication and ownership checks; the client requests fresh signed URLs on load instead of storing them in project data. Only the `assetId` is persisted in layer data.
- **Upload validation and starting limits (Approved — P8; configurable):** baseline image uploads are PNG, JPEG and WebP only. Initial caps are **10 MB per image and 4096×4096 px** (both configurable; client and server re-validate); SVG upload remains MVP-stretch and is not shown until sanitisation/validation exists. Validate magic bytes/MIME allowlist, size caps and pixel dimensions; uploads use presigned `PUT` directly to R2 through the storage adapter, with a **5-minute** presigned PUT lifetime (P8). Rejected or unregistered `pending` assets expire.
- **Signed GET lifetime (Approved — P8; configurable):** private asset, export, thumbnail and export-download signed GET URLs have an initial **10-minute** lifetime. Clients request a fresh URL on load or on download failure; signed URLs are never stored in project data.
- **Processing:** MVP uses browser APIs for thumbnails/previews; optional server-side optimisation later.
- **CORS requirement:** the private user bucket must allow GET requests from the app origin so 2D canvas images load without tainting the canvas (required for browser exports) and 3D textures can load. Verified as an implementation task in Phase 3/6.
- **Texture pipeline for 3D:** panel canvas → `CanvasTexture`/`DataTexture` bound to print-area material slot; old textures disposed on replacement/unmount (avoid GPU memory leaks); one preview texture per print area.
- **Texture limits (initial target, Decision D5):** cap canvas preview texture size at ~2048×2048 as the medium-budget starting point; higher sizes only for export or high-end devices. Final texture sizes, compression formats and print-area resolution standards are confirmed in Phase 4 after the first T-shirt model is tested (Section 13.6).
- **Project thumbnails (Approved — Decision D11):** generated in the browser from a **3D snapshot** when saving the project; if 3D rendering is unavailable or fails, a **panel-preview image** from `editor2d` is used as fallback. The thumbnail is uploaded to the private user bucket at `users/{userId}/projects/{projectId}/thumbnail.webp` and its `thumbnail_storage_key` is saved on the project; the dashboard displays it via a short-lived signed GET URL. Thumbnail upload failure never blocks saving the project.
- **Exports (Approved — Decision D10):** panel PNG, 3D snapshot and spec PDF are generated in the browser, uploaded to the private user bucket at `users/{userId}/exports/{projectId}/{exportId}/{safeFilename}` via presigned PUT, and recorded in the `exports` table (type, filename, size, storage key, source type and saved design configuration/version or unsaved-state identifier). Downloads use short-lived signed URLs. Exports are design files/previews, not production-certified manufacturing outputs.
- **Cleanup:** deleting an asset checks for references in projects; referenced assets are protected or removed only with explicit user action. Unclaimed pending uploads expire by policy. Expired/revoked session rows are handled separately by the future retention requirement (Section 8.7); no automatic deletion is implemented in Phases 3–6.

### 8.6 API Communication

- JSON over HTTPS; consistent versioned base path `/api/v1`.
- **Success envelope (Approved — P6):** `{ data: ... }`. **Errors:** `{ error: { code, message, details? } }` with no stack traces in production.
- **Pagination (Approved — P6):** all list endpoints use opaque cursor pagination: accept a `cursor` query parameter and return `{ data: [...], nextCursor: string | null }`. Lists remain paginated even when currently small.
- All responses are validated; client uses a typed fetch wrapper and maps server errors to user-friendly messages.
- No secrets or internal IDs are exposed beyond what the UI needs; private object storage URLs are short-lived signed URLs (initial 10-minute GET / 5-minute presigned PUT lifetimes — P8, configurable) and never stored in project data.
- CSRF-protected state-changing requests send the matching CSRF token header (Section 8.7).
- Future real-time collaboration would introduce WebSockets; MVP does not need them.

### 8.7 Authentication and Security

- **Approved auth implementation (P3, resolving provisional D4):** authentication uses **custom database-backed sessions** in `server/auth`. Current Auth.js Credentials is **not used**: its documented constraints require JWT sessions and do not natively provide the required database-backed, hashed-token, revocable sessions. D4's validation outcome and the approved custom-session fallback are recorded in Appendix B; no Auth.js package or catch-all auth route is included. Session access stays behind `requireUser()` and ownership helpers so route handlers remain independent of session internals.
- **Separate registration flow:** registration is handled by `POST /api/v1/auth/register` in the server layer: Zod-validated input, rate limiting, origin checks, normalised lowercase email with uniqueness check, password hashed with the approved algorithm, and the user created only through the registration service (Prisma) — never directly from the client or a route handler. Responses avoid revealing whether an email exists, and registration does not create a session. After creation the user signs in through the approved custom login flow (`POST /api/v1/auth/login`) or is sent to `/login` with a success notice.
- **Password hashing (owned by P3):** passwords are stored only as salted adaptive hashes using **Argon2id** after actual verification in the target Vercel runtime with current parameters; if Argon2id cannot be verified there, the approved fallback is **bcrypt** with a strong cost verified for that runtime. P3 owns the hashing library, parameters and runtime verification; P4 includes no password-hashing package. Registration and login/password-change verification use the same scheme. Plaintext passwords are never stored, logged or echoed.
- **Session token storage and validity:** login creates a fresh session. A cryptographically secure random **256-bit opaque token** is sent to the client only in the session cookie; the database stores only its **SHA-256 hash** in `sessions.token_hash` (unique index). The raw token is never stored or logged. A session is accepted only when the cookie token hashes to an existing `sessions` row that is unexpired (`expires_at` in the future), unrevoked (`revoked_at` is null) and linked to an active, non-deleted user. Missing, malformed, expired, revoked or inactive-user sessions are rejected (`401`) and grant no access.
- **Fixed seven-day lifetime and lifecycle (P3/P8):** each session has a fixed **seven-day absolute lifetime** from creation; `expires_at` is not extended by activity, refresh or request use (no sliding expiry). Login creates a new session with a new token/expiry. Logout is CSRF-protected, sets `revoked_at` on the current session and clears the session/CSRF cookies. Password change verifies the current password, validates the new password, and in one database transaction updates the password hash, revokes all other sessions for the user (`revoked_at`) and rotates the current session (new opaque token and cookies). When password reset is implemented (MVP-stretch), it must revoke all existing sessions for the user; the user then signs in again. Expired or revoked sessions are never reactivated.
- **Cookie controls:** the session cookie is `HttpOnly`, `Secure` in production, `SameSite=Lax`, `Path=/`, has no `Domain` attribute, and uses `Max-Age` aligned with the fixed seven-day lifetime. Login and password-change rotation issue new session/CSRF cookies. Session and CSRF tokens are never stored in `localStorage`/`sessionStorage`, placed in URLs or written to logs.
- **CSRF protection:** every state-changing cookie-authenticated request requires a valid **session-bound CSRF token** using an HMAC-signed double-submit pattern: a non-`HttpOnly` CSRF cookie readable by the app plus a matching `X-CSRF-Token` header. The token carries a random nonce, signing-key identifier, expiry and session binding; the server verifies the HMAC, key ID, expiry, session binding and matching header/cookie value (constant-time comparison where applicable). Only the signed double-submit token is exposed to the client in the non-`HttpOnly` cookie and matching header; the HMAC keys and server-side session-binding verification state stay on the server. Verification is **fail-closed**: a missing, malformed, expired, mismatched or unverifiable token is rejected before any mutation, as is missing/invalid CSRF key configuration. CSRF tokens are invalidated on logout, session expiry or revocation, and session rotation. Public login/registration requests use same-origin/Origin checks and rate limits.
- **CSRF secret storage and rotation:** HMAC signing keys are server-side secrets held in server environment variables, distinct per environment and separate from other credentials; they are never committed, exposed to client code or logged. Key identifiers in tokens support planned rotation: the current key signs, the previous key remains accepted only during the approved overlap, and the retired key is removed. Emergency rotation/invalidation removes a compromised key immediately so tokens signed with it are rejected. Verification fails closed if a required key is unavailable or malformed.
- **Password-change outcome and cookie delivery:** the password-change request performs the hash update, revocation of other sessions and current-session rotation transactionally; the response sets the new session and CSRF cookies. If the transaction commits successfully but the new cookie is not delivered or established (for example a lost response or failed/ignored `Set-Cookie`), the old session is no longer valid and the app must **force re-login with the new password**. An indeterminate outcome (for example timeout or network loss before a response is known) must never be retried automatically; the user is forced to authenticate again before attempting further protected actions.
- **Session retention (future operational requirement — documentation only):** **no automatic session deletion is implemented in Phases 3–6.** Expired and revoked `sessions` rows may remain in the database, and authentication correctness must not depend on deleting rows. Before production launch, **Phase 10 must define and obtain approval for a session-retention/purge policy** covering retention windows for expired/revoked rows, the purge mechanism, safe deletion criteria (never delete an active session; only sessions that are expired or revoked), handling of optional metadata, backups and restore behaviour, and purge monitoring. This records a future operational requirement only; it does not authorise a purge job, scheduler or automatic deletion now.
- **Rate limiting (P7/P8):** registration, login, password change, presign/upload and export registration are rate-limited using a **Neon-backed database rate limiter** with a small internal non-domain technical table and environment-configurable thresholds. Shared state in PostgreSQL keeps limits consistent across serverless instances without an additional vendor; P7 owns the mechanism and P8 includes rate limits in the configurable operational limits.
- **Private user objects:** user uploads, exports and project thumbnails are stored only in the private R2 user bucket and are never served through public URLs; API read/download URLs are short-lived signed GET URLs issued only after authentication and ownership checks.
- **Authorization checks** at the data-access layer; ownership filters on all queries.
- **Input validation everywhere;** parameterized queries via ORM.
- **File upload security:** allowlist types, size caps, no executable content served from user buckets; attach safe content headers (e.g., `Content-Disposition` on downloads; images served from a domain that cannot run app JS).
- **HTTPS only in production;** security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).
- **Secrets stored in hosting environment variables,** never committed.
- **Privacy-conscious logging:** no passwords, tokens or full personal data in logs.

### 8.8 Modular Product Architecture

- **Layer 1 — Data:** categories → garment models → versions → manifests. Entities and APIs are product-neutral; nothing in the data model is specific to T-shirts.
- **Layer 2 — Editor capabilities:** a capability set derived from the model manifest tells the editor which panels exist, which material slots and print areas are editable, which views exist, and which controls to show.
- **Layer 3 — Generic UI components:** panel tabs, layer list, colour/fabric pickers, view buttons render from capability data. `editor2d` renders one tab per declared panel (no hard-coded "front"/"back" names); `editor3d` binds print textures only for declared print areas and shows colour/fabric controls only for declared material slots.
- **Layer 4 — Category-specific assets only:** unique modelling lives in Blender/assets, manifests and seed rows, never in conditional UI code. `modules/editor2d`, `modules/editor3d` and `modules/editor-core` must not contain `if (category === …)` branches.
- **Manifest as the contract:** `panels[]` (key, label, dimensions, ordering), `printAreas[]` (panel key → UV island bounds/orientation), `materialSlots[]` (editable slot, default material, whether colour is editable), `views[]` (camera presets), defaults and coordinate conventions. Manifests are validated with Zod (Decision D13) before use.
- Example: adding a hoodie with front, back and sleeve print areas should require a new GLB + manifest + material/texture seed rows, and zero changes to `editor2d`/`editor3d` core modules (small generic features may still be needed; that is acceptable and expected).
- **Future categories (not implemented now):** shoes/sneakers, caps, bags/backpacks and other accessories reuse the same generic entities and editor capabilities; they are not seeded, bundled or built until their approved phases. A genuinely new interaction type would be added as a generic capability (with approval), never as a category-specific hack.

### 8.9 Data Flows

These flows describe the MVP architecture. They are design specifications only; no code exists yet.

#### 8.9.1 User Registration and Login

**Registration (separate flow — P3):**
1. User submits the registration form in `modules/auth` → `POST /api/v1/auth/register`.
2. Route handler rate-limits and origin-checks the request, validates input with Zod, and delegates to the `server/auth` registration service.
3. The service normalises the email, checks uniqueness, hashes the password with the approved algorithm (P3), and creates the `users` row through Prisma (Neon).
4. The response is generic (never reveals whether an email exists) and creates no session. The user then signs in through `POST /api/v1/auth/login`, or is redirected to `/login` with a success notice.
5. Login (`POST /api/v1/auth/login`) verifies credentials with the same hashing scheme, creates a fresh `sessions` row storing only the SHA-256 hash of a random 256-bit opaque token, sets the `HttpOnly` session cookie and a session-bound CSRF cookie with the fixed seven-day expiry, and returns the current user/session summary. Logout (`POST /api/v1/auth/logout`) is CSRF-protected and sets `revoked_at` on the current session.
6. `(app)` layout and every protected API route call `requireUser()` from `server/auth`, which accepts only an unexpired, unrevoked session belonging to an active user; services apply `userId` ownership scoping to all queries.

#### 8.9.2 Creating a New Clothing Design

1. Dashboard → "New Project" → category list (`GET /api/v1/categories`) → models (`GET /api/v1/categories/:slug/models`).
2. User selects a model (e.g., T-shirt `v1`); the UI calls `POST /api/v1/projects { garmentModelId }`.
3. `projectService` verifies the model is active, creates a `projects` row pinned to the model's active version, creates the first dedicated `design_configurations` row with a default design state derived from the manifest (empty panels, default material selections) and sets `projects.current_design_configuration_id` to that row.
4. User is routed to the editor for that project.
5. Editor loads project and design state (`GET /api/v1/projects/:id`), model metadata/manifest, and the shared GLB/texture URLs.
6. `editor-core` hydrates the Zustand store; `editor2d` builds panel tabs from `manifest.panels[]`; `editor3d` loads the GLB and applies default materials. WebGL is never rendered on the server.

#### 8.9.3 Uploading Images and Logos

1. User selects a file in `modules/assets`; the browser checks type and size before requesting an upload URL.
2. `POST /api/v1/uploads/presign { kind: "image", filename, mimeType, sizeBytes }`: the server authenticates, validates the allowlist and size caps, creates an `uploaded_assets` row with status `pending` and a generated storage key `users/{userId}/assets/{assetId}/{safeFilename}`, and the storage adapter returns a short-lived presigned `PUT` URL.
3. The browser `PUT`s the file directly to R2. On failure the asset remains `pending` and expires later.
4. `POST /api/v1/assets { assetId, width, height, mimeType }` confirms the object exists, re-validates metadata and marks the asset `ready`.
5. `editor2d` adds the image layer referencing only the `assetId` (never a signed URL). The image is loaded via a fresh short-lived signed GET URL with CORS so the canvas is not tainted for export.
6. On reload, the editor resolves each referenced `assetId` to a new signed GET URL through the authenticated assets API.
7. `DELETE /api/v1/assets/:id` is blocked or requires confirmation if any of the user's projects references that asset in `design_state`. Private objects are never exposed through public URLs.

#### 8.9.4 Synchronizing 2D Designs with the 3D Garment

```
User edits canvas (drag / resize / text)
        │
        ▼
editor2d updates canvas objects ──► emits panel-change(panelKey)
        │
        ▼
editor-core Zustand store updated (serializable design JSON = source of truth)
        │  debounce during drag (~100–150 ms); commit immediately on pointerup / text change
        ▼
editor2d renders that panel offscreen at preview resolution (initial target 2048×2048)
        │  transparent background; artwork pixels only
        ▼
publish preview texture + revision for panelKey
        │
        ▼
editor3d:
  - maps texture into the print-area UV island declared in the manifest
    (orientation/flip from manifest; correctness validated in Phase 4)
  - applies CanvasTexture to the print-area material slot
  - disposes the previous texture (one preview texture per print area)
```

- No server request is made per edit; 2D→3D synchronization is local to the browser.
- Material/colour changes are applied directly by `editor3d` from the store and do not re-render 2D panels.
- If the 3D asset fails to load, 2D editing and saving continue to work; a "3D unavailable" state is shown.

#### 8.9.5 Saving and Reopening Projects

**Save (manual Save only — no autosave in MVP, Decision D12):**
1. User clicks Save (or attempts to leave with unsaved changes and confirms/cancels the warning).
2. `editor-core` serializes `design_state` (activePanelKey, materialSelections, panels with layers, notes) and validates it against the shared Zod schema for the current `schema_version` (Decision D13).
3. `PATCH /api/v1/projects/:id { name?, designState, schemaVersion }` → `projectService` checks ownership, validates, inserts a new immutable `design_configurations` row (version incremented), updates `projects.current_design_configuration_id` to that row and updates `projects.last_saved_at`.
4. Thumbnail (Decision D11): `editor3d` produces a 3D snapshot; if 3D is unavailable or snapshot generation fails, `editor2d` supplies a panel-preview image. The thumbnail is uploaded to the private user R2 bucket at `users/{userId}/projects/{projectId}/thumbnail.webp` and its `thumbnail_storage_key` is attached to the project. A thumbnail failure does not fail the project save.
5. Response confirms the saved state; `editor-core` marks the store clean. A failed save shows an error and never reports success.

**Reopen:**
1. Editor requests `GET /api/v1/projects/:id` → project, pinned model version, latest design state, signed thumbnail URL.
2. `editor-core` hydrates Zustand from the saved design state.
3. `editor2d` restores every panel's layers; image layers resolve `assetId` → fresh short-lived signed GET URL; text layers re-render with bundled fonts; material selections are reapplied.
4. `editor3d` loads the **pinned model version's** GLB and manifest, applies material selections, and receives regenerated preview textures from the 2D state → same visual result as when saved.
5. Older `schema_version` values pass through a migration function before hydration.

#### 8.9.6 Exporting the Final Design

1. User chooses export type and panel/view in `modules/exports`.
2. **Panel PNG:** `editor2d` renders the target panel offscreen from design state (not the visible canvas) at the print-area pixel dimensions defined by the manifest and finalized budgets (Phase 4), transparent background.
3. **3D snapshot:** `editor3d` renders the current view at the chosen resolution and returns a PNG blob.
4. **Spec PDF:** generated in the browser from stored project data and manifest (garment/model version, colour/material selections, panel list, thumbnail, notes); fonts are bundled so the output does not depend on runtime font downloads.
5. Each generated file: `POST /api/v1/uploads/presign` with kind `export` → direct `PUT` to the private user R2 bucket key `users/{userId}/exports/{projectId}/{exportId}/{safeFilename}` → `POST /api/v1/projects/:id/exports` stores metadata (type, filename, size, storage key, `source_type`, saved design configuration/version when `saved`, or `unsaved_state_id` when `unsaved`) in PostgreSQL and returns a short-lived signed download URL. For saved-source exports, the server verifies that the referenced saved configuration and version belong to the project; for unsaved-source exports, the identifier is opaque correlation metadata and never persists the unsaved design state.
6. Browser downloads the file; export metadata (including its saved/unsaved source) is listed in the dashboard's Details & exports drawer for the project for later signed downloads (Section 16.5.8).
7. Export files are design files/previews, not production-certified outputs. Baking designs into GLB is Post-MVP (Phase 9 candidate, if validated); generating manufacturing files is Future.

### 8.10 Proposed Module Structure

Proposed layout for `source-code/` (created in Phase 3; **not yet created**):

```
source-code/
├── app/
│   ├── (public)/
│   │   ├── page.tsx                  landing
│   │   ├── catalog/                  categories + model selection (inline details)
│   │   └── auth/                     login, register
│   ├── (app)/
│   │   ├── layout.tsx                session-guarded shell
│   │   ├── dashboard/                project list + account settings
│   │   └── editor/[projectId]/       editor workspace (client-rendered)
│   └── api/
│       ├── health/route.ts            deployment health check
│       └── v1/
│           ├── auth/
│           │   ├── register/route.ts   separate registration (creates no session)
│           │   ├── login/route.ts      custom session login (token hash + cookies)
│           │   ├── logout/route.ts     revoke current session
│           │   └── session/route.ts    current session summary
│           ├── me/                     profile, password, preferences routes
│           ├── categories/...
│           ├── models/...
│           ├── projects/...            includes exports history + download URL
│           ├── uploads/presign/...
│           └── assets/...
├── modules/
│   ├── auth/                         auth pages logic, session UI helpers
│   ├── catalog/                      catalogue UI + data hooks
│   ├── projects/                     dashboard/project UI + hooks
│   ├── assets/                       upload flow + asset picker
│   ├── editor-core/                  Zustand store, undo/redo, save, editor contracts
│   ├── editor2d/                     Fabric.js wrapper/tools/layers/panel render
│   ├── editor3d/                     R3F scene, loader, materials, print-area bindings
│   └── exports/                      PNG / snapshot / spec PDF generation + upload
├── server/
│   ├── auth/                         token hashing/lookup, CSRF, guards, rotation/revocation, registration service
│   ├── services/                     catalogService, projectService, assetService, exportService, rate limiter
│   ├── storage/                      storageAdapter interface + r2Adapter (only S3 SDK usage)
│   └── db/                           Prisma client singleton
├── shared/
│   ├── schemas/                      Zod: design_state, manifest, API payloads
│   ├── types/                        shared TypeScript types
│   ├── constants/                    limits, error codes, defaults
│   ├── api/                          typed fetch client
│   └── ui/                           small accessible UI primitives
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed/                         categories, T-shirt model, materials, textures
└── public/                           app icons/fonts only (not garment assets)
```

Simple working rules: one feature per module folder; UI never imports Prisma or S3 SDK; new feature code starts inside its owning module; code moves to `shared/` only when at least two modules use it.

### 8.11 Approved Architecture vs Validation Tasks

Approved architecture is settled and implemented as specified. Validation tasks are implementation checks that confirm the approved (or provisional) direction works; they do not reopen a decision unless the check fails.

| Item | Status | Approved direction | Still to validate (implementation task) | Phase |
| --- | --- | --- | --- | --- |
| Single modular Next.js app | Approved (D6) | One app; modules, services, adapter, shared boundaries | Enforce boundaries in code review and folder setup | 3 |
| Editor state store | Approved (D7) | Zustand in `editor-core`; transient 3D state separate | Store/serialization round-trip tests | 6 |
| Zod validation | Approved (D13) | Single schema library for API, design state, manifests | Round-trip and invalid-payload tests; manifest validation in scripts | 3–4 |
| Print-area UV islands | Approved architecture (D8) | Dedicated print-area UV islands declared in manifest | Correctness with real T-shirt GLB + print test textures (orientation, flip, scale, stretch, seams) | 4 |
| Private user assets | Approved (D9/P2) | Keys only in the private R2 user bucket; short-lived signed GET only | CORS for canvas/3D loading, signed URL generation, no public URL check | 3, 6 |
| Exports | Approved (D10) | Browser-generated, uploaded to private R2, metadata in PostgreSQL | Presign upload, metadata record, signed download, canvas export not tainted | 6 |
| Thumbnails | Approved (D11) | 3D snapshot on save; panel-preview fallback | Snapshot success and forced fallback path tested | 6 |
| Save behaviour | Approved (D12) | Manual Save only; unsaved-changes warning; no autosave | Save/reload round-trip and unsaved warning test | 6 |
| Catalogue management | Approved (D14) | Seed scripts + asset-upload script; no admin UI in MVP | Scripts validated on dev Neon + R2 | 3 |
| Prisma / R2 / Neon / Vercel | Approved (D2, D3) | Approved platform stack | Setup & smoke tests | 3 |
| Fabric.js | Provisional (D1) | Preferred 2D engine | React prototype validation | 2/3 |
| Custom database-backed sessions + separate registration | Approved (P3; resolves D4) | Opaque token hash only in `sessions`; fixed 7-day expiry; CSRF; revocation/rotation | Implementation checks (not open architecture decisions): token hashing, cookie flags, CSRF rotation, expiry/revocation and password-change outcomes | 3 |
| 3D / print budgets | Provisional (D5) | Medium budgets as initial target | Measured on first T-shirt, then finalized | 4 |

---

## 9. Database Requirements

The database is **Neon PostgreSQL** (Approved — Decision D3), accessed through **Prisma** (Approved for MVP — Decision D2) with migrations. All tables use **UUID primary keys** (Approved — P1) and `created_at`; foreign keys use matching UUID types (Approved — P5). Mutable tables also include `updated_at`; `sessions` is mutable (`revoked_at`, `updated_at`) and is **not** append-only. Immutable append-only records that are not updated after creation intentionally omit `updated_at`: `design_configurations` (immutable saved versions) and `exports` (immutable metadata rows). Soft delete (`deleted_at`) where recovery matters (projects).

### 9.1 Entity Overview

| Entity | Purpose | MVP? |
| --- | --- | --- |
| `users` | Accounts and roles | Yes |
| `sessions` | Server-side session records (token hash, expiry, revocation; Approved — P3/P5) | Yes |
| `product_categories` | Clothing and future product categories | Yes |
| `garment_models` | Specific 3D model variants belonging to a category | Yes |
| `garment_model_versions` | Immutable published versions with asset keys and manifest reference | Yes (can be a version column in MVP if kept simple; separate table recommended) |
| `materials` | Named materials/fabrics available per category or garment | Yes |
| `textures` | Texture files (tileable fabrics, normal maps, thumbnails) linked to materials | Yes |
| `uploaded_assets` | User-uploaded images (private R2 objects; metadata only, not the files themselves) | Yes |
| `projects` | Saved user design projects | Yes |
| `design_configurations` | Immutable versioned saved design configurations per project; each manual save inserts a dedicated row with structured JSONB design state (no embedded JSONB on `projects`) | Yes |
| `exports` | Metadata for browser-generated export files stored privately in R2 (Approved — Decision D10) | **Yes (MVP metadata required)** |

Print-area definitions are **not** a separate initial table: they live only in the garment version manifest JSONB (`printAreas[]`, `panels[]`) and are validated by the shared Zod schema; no `print_areas` table is created in the initial schema (Approved — P5). `textures` is the normalised texture table linked to materials (Approved — P5).

The P7 rate limiter uses one small **internal technical table** in Neon. It is not a domain entity, is not exposed by the API and stores no user content; its thresholds are environment-configurable (Section 8.7).

### 9.2 Main Entities and Key Fields

**users**
- `id`, `email` (unique, citext or normalized lowercase), `password_hash`, `display_name`, `role` (`user` | `admin`), `theme_preference` (`light` | `dark` | null; nullable, account-synced Light/Dark preference; `null` falls back to device preference then Light — founder decision Q1, Section 16.1), `email_verified_at` (nullable), `created_at`, `updated_at`, `deleted_at`.
- `theme_preference` is updated only through an authenticated, owner-scoped account/preferences endpoint; `null` means no account preference has been stored. There is no `system` value in MVP.

**sessions** (Approved — P3/P5)
- `id` (UUID PK), `user_id` (UUID FK), `token_hash` (unique SHA-256 hash of the 256-bit opaque session token; the raw token is never stored), `expires_at` (fixed seven days after creation; never extended), `revoked_at` (nullable; set on logout, password-change revocation of other sessions, or future password reset), `created_at`, `updated_at`, optional `user_agent`/`ip` metadata.
- Rows are mutable for revocation and rotation bookkeeping (not append-only). A session is valid only when the presented token hashes to `token_hash`, `expires_at` is still in the future, `revoked_at` is null and the linked user is active and not deleted. Logout sets `revoked_at`; password change revokes other sessions and rotates the current session in a transaction (Section 8.7). No automatic deletion occurs in Phases 3–6; the future retention/purge policy is a Phase 10 pre-launch requirement.

**product_categories**
- `id`, `slug` (unique), `name`, `description`, `kind` (`apparel` | `accessory` | `other`), `status` (`active` | `hidden`), `sort_order`, timestamps.

**garment_models**
- `id`, `category_id` FK, `slug` (unique within category), `name`, `description`, `status` (`draft` | `active` | `archived`), `thumbnail_asset_key`, `active_version_id` (FK to versions), `default_material_id` optional, timestamps.

**garment_model_versions**
- `id`, `garment_model_id` FK, `version_label` (e.g., `v1`), `model_asset_key` (path to GLB in storage), `manifest_asset_key` or `manifest` JSONB, `polycount` metadata optional, `published_at`, `is_active`, timestamps.

**materials**
- `id` (UUID PK), `name`, `slug`, `category_id` nullable (global or category-scoped UUID FK), `default_color_hex` nullable, `metalness`, `roughness`, `uv_scale` default, `status`, timestamps.
- Texture maps are normalised in the `textures` table via `material_id` FK (Approved — P5); `materials` does not duplicate base-colour, normal or roughness file-key columns.

**textures**
- `id` (UUID PK), `material_id` (UUID FK), `type` (`base_color` | `normal` | `roughness` | `thumbnail` | `other`), `storage_key`, `width`, `height`, `format`, timestamps.

**uploaded_assets**
- `id` (UUID PK), `user_id` (UUID FK), `kind` (`image` | `logo` | `other`), `storage_key` (key in the private user bucket: `users/{userId}/assets/{assetId}/{safeFilename}`), `original_filename`, `mime_type`, `size_bytes`, `width`, `height`, `status` (`pending` | `ready` | `failed`), timestamps.
- Pending state covers presigned upload in progress; unclaimed pending uploads expire later. Objects are private and accessed only through short-lived signed GET URLs.

**projects**
- `id`, `user_id` FK, `garment_model_id` FK, `garment_model_version_id` FK (pins the design to the exact asset version), `name`, `status` (`draft` | `saved` | `archived`), `thumbnail_storage_key` nullable (private R2 object generated from a 3D snapshot or panel-preview fallback — Decision D11), `current_design_configuration_id` nullable FK to the newest saved `design_configurations` row (dedicated table; no embedded JSONB on `projects`), `last_saved_at`, timestamps, `deleted_at`.

**design_configurations**
- `id` (UUID PK), `project_id` (UUID FK), `version` (integer, increments on save; unique per project), `schema_version`, `design_state` JSONB, `created_at` (append-only row; no `updated_at` — Section 9 timestamp exception).
- Constraints (Approved — P5, unchanged append-only rules): `(project_id, version)` is unique; a saved configuration is never updated or overwritten. Each manual save inserts a new immutable row, and the project update that points `current_design_configuration_id` at it is atomic. Every saved configuration referenced by an export is retained for the lifetime of the project so saved-export provenance remains resolvable. Version-history UI, restore and compare are Post-MVP (saved design history/versions, Phase 9).
- `design_state` structure (validated by Zod schema, also stored in shared code):
  - `activePanelKey`
  - `materialSelections`: `{ [slotName]: { materialId, colorHex } }`
  - `panels`: `{ [panelKey]: { widthPx, heightPx, layers: Layer[] } }`
  - `camera`: optional default view
  - `notes`: optional user notes for the spec PDF
- `Layer` shape (minimum): `id`, `type` (`image` | `text` | `shape`), `name`, `visible`, `locked`, `opacity`, `x`, `y`, `width`, `height`, `rotation`, `zIndex`, plus type-specific `style`/`text`/`assetId`.
- Keeping immutable save versions enables recovery, audit and exact saved-export provenance; rows referenced by exports are retained in MVP, while a version-history browsing/restore UI is Post-MVP. Camera/transient 3D state is not stored as authoritative design state (Decision D7).

**exports** (MVP metadata — Approved — Decision D10)
- `id` (UUID PK), `project_id` (UUID FK), `user_id` (UUID FK), `type` (`panel_png` | `snapshot_png` | `spec_pdf` | other future types), `panel_key` nullable, `filename`, `storage_key` (key in the private user bucket: `users/{userId}/exports/{projectId}/{exportId}/{safeFilename}`), `mime_type`, `size_bytes`, `status` (`ready` | `failed`), `source_type` (`saved` | `unsaved`), `design_configuration_id` (nullable UUID FK to `design_configurations.id`; required when `source_type = saved`; exact saved configuration used), `design_version` (nullable integer; copied from the saved configuration; required when `source_type = saved`), `unsaved_state_id` (nullable UUID; required when `source_type = unsaved`; client-generated opaque correlation identifier for the in-memory source state), `created_at` (append-only row; no `updated_at` — Section 9 timestamp exception).
- Source metadata rules (Approved — P5; unchanged append-only rules): saved-source exports reference the exact `design_configurations` row and version used and require both `design_configuration_id` and `design_version`, with `unsaved_state_id` null; unsaved-source exports never create or update a `design_configurations` row and require `unsaved_state_id` with both saved-design fields null. Application/Zod validation and database `CHECK` constraints enforce the required fields for each `source_type`; the service also verifies that the referenced configuration belongs to the project. `unsaved_state_id` is audit/correlation metadata only — it does not store the design state, does not enable draft restoration and is not an autosave mechanism.
- Export files are generated in the browser and uploaded to the private user R2 bucket before metadata registration; a `failed` record may be kept for diagnostics or discarded. Signed download URLs are generated on demand and never stored. Export rows remain append-only under the existing rules; no update or delete policy is added in this phase.

### 9.3 Relationships

```
users (1) ──< sessions (N)
users (1) ──< projects (N)
users (1) ──< uploaded_assets (N)
users (1) ──< exports (N)
product_categories (1) ──< garment_models (N)
garment_models (1) ──< garment_model_versions (N)
garment_model_versions (1) ──< projects (N)
materials (0..1 category / global) ──< textures (N)
projects (1) ──< design_configurations (N)   (each manual save inserts a new immutable version)
design_configurations (1) ──< exports (N)   (optional FK: exports.design_configuration_id set for saved-source exports; null for unsaved-source exports)
projects (1) ──< exports (N)
projects (N) >── uploaded_assets (via layer.assetId references inside design_state JSON)
```

- All primary keys and foreign-key relationships use UUIDs (Approved — P1/P5). `sessions.user_id` references `users.id`; `textures.material_id` references `materials.id`; `exports.design_configuration_id` is null for unsaved-source rows.
- `print_areas` is not a table in the initial schema (P5); garments and projects reference the manifest JSON on `garment_model_versions`, which owns the print-area definitions.
- Note: references from `design_state` layers to `uploaded_assets` are application-enforced (JSON), so asset deletion must check project references. If stronger integrity is needed, normalize panel layers into tables — not required for MVP.

### 9.4 Data Rules and Constraints

- Primary and foreign keys are UUIDs (P1/P5).
- Unique: `users.email`, `product_categories.slug`, `(garment_models.category_id, slug)`, `sessions.token_hash`, `design_configurations(project_id, version)`.
- `projects.user_id` is always included in ownership-scoped queries; `exports` and `uploaded_assets` queries are likewise owner-scoped.
- Deleting a garment model version is blocked while referenced by projects; archive instead.
- `design_state` always validated against the current `schema_version` (Zod — Decision D13); add migration functions for older schema versions.
- `design_configurations` rows are immutable append-only; `exports` rows are immutable append-only metadata. Save inserts a new configuration and updates the project pointer atomically; exports validate `source_type` and their FK/version fields in the service, Zod and database constraints (Section 9.2).
- `sessions` is mutable for revocation/rotation bookkeeping: `token_hash` is unique, `expires_at` is fixed and not extended on use, `revoked_at` marks revocation, and `updated_at` records mutable row changes. No automatic session deletion is implemented in Phases 3–6; Phase 10 must approve a retention/purge policy before launch (Section 8.7).
- Indexes: `projects(user_id, updated_at desc)`, `uploaded_assets(user_id, created_at)`, `exports(project_id, created_at)`, `garment_models(status, category_id)`, `sessions(user_id)`, unique index on `sessions(token_hash)`, and foreign keys as needed.
- No `print_areas` table is created initially (P5); print-area definitions remain in the version manifest JSON, validated with Zod. The P7 rate-limiter table is an internal technical table, not a domain entity.

---

## 10. AI-Assisted Development Strategy

### 10.1 Division of Responsibilities

| Tool | Primary role | Typical tasks | Guardrails |
| --- | --- | --- | --- |
| **OpenCode** | Primary AI coding agent | Repository exploration, implementing features and fixes, creating/editing project files, running build/lint/test commands, debugging from real error output, keeping documentation in sync | Works from this PRD and small scoped tasks; every change reviewed and tested; should not invent unverified library APIs |
| **Claude** | Additional AI assistant | Requirements analysis, architecture decisions, breaking down roadmap phases into tasks, solving tricky technical problems (UV mapping approach, texture sync, performance), reviewing code/diffs from OpenCode, critiquing UX and data models | Output is advisory until reviewed and merged; no unreviewed "large rewrites" |

### 10.2 AI-Assisted Development Workflow

1. **Planning:** Start from this PRD and the current roadmap phase. Write a short task plan (files to touch, acceptance criteria, risks). Use Claude for design/architecture questions; keep decisions recorded in the document or a decisions log.
2. **Implementation:** OpenCode implements the scoped task in small increments following existing project conventions. Prefer extending existing modules over new abstractions.
3. **Testing:** For each task, run type checks, lint, unit tests, and manual checks in the browser where UI/3D is involved. For 3D specifically, verify the rendered result visually — screenshots, view rotations, colour checks — because build success does not prove the scene looks right.
4. **Review:** Claude reviews diffs for correctness, security (authz, validation), maintainability and adherence to this PRD. The human founder makes final decisions.
5. **Improvement:** Fix findings, update documentation/changelog, and record shortcuts or technical debt explicitly (for example, a comment noting a temporary limit and when to upgrade).

### 10.3 Rules for AI-Assisted 3D Work (Important)

- **Do not assume AI can automatically produce production-ready 3D garment assets.** AI can write Blender scripts, generate placeholder meshes, or adjust manifests, but every garment model, UV layout, print area and texture must be **verified by a human in a viewer** (e.g., inspecting the GLB and testing the live editor).
- Generated or downloaded 3D assets require a **licence check**. Only assets with clear reuse rights (original work, CC0/public-domain, or licensed) may be added to `assets/` or storage.
- Prefer placeholder assets clearly labelled as placeholders until real reviewed assets exist.
- For library APIs in fast-moving tools (Three.js, R3F, Drei, Fabric.js, Next.js, Prisma and the approved P4 libraries), consult current documentation before implementing — AI models may otherwise use outdated APIs. This is especially required for provisional choices (Fabric.js; 3D/print budgets) and P3's Argon2id Vercel-runtime verification, which must be checked in the phases noted in Appendix B and before use. No Auth.js API is part of the approved plan.
- When working on 3D assets or editor sync, treat print-area UV islands as an approved direction that still requires Phase 4 validation with a real T-shirt GLB and print test textures; never hard-code category-specific logic in the editors; never expose private user uploads/exports through public URLs; never describe 3D assets or exports as production-certified.
- Never let an agent run destructive commands (deleting assets, rewriting migrations) without human confirmation.

### 10.4 Prompting and Context Practices

- Give the agent this PRD path and the relevant section for the task; reference concrete files and acceptance criteria.
- Keep tasks small (one feature or bug at a time); request a summary of changes and verification steps.
- Ask the agent to report what was **not** verified; do not accept "it works" without evidence (tests run, screenshot inspected).
- Store project conventions (folder structure, naming, scripts) in a short `AGENTS.md`/`README.md` when the code project is created. That file is a future Phase 1/3 deliverable, not part of this task.

---

## 11. Development Roadmap

Phases are ordered for progressive delivery. Each phase ends with a review checkpoint and documented status. Phase contents may be trimmed, but phases are not skipped ahead of MVP-critical ones.

### Phase 1 — Project Foundation
- Finalize this PRD; maintain the Decision Register (Appendix B) and backlog. Approved decisions (Prisma, Cloudflare R2, Neon PostgreSQL, Vercel, single modular Next.js app, Zustand, print-area UV architecture, private user assets, browser-generated exports with DB metadata, thumbnails with panel fallback, manual Save only, Zod, seed/asset-upload scripts, and the approved Phase 3 Technical Plan P1–P9 — including custom database sessions resolving D4) are inputs to setup. Provisional decisions (Fabric.js; 3D/print budgets) stay open until their listed validation tasks succeed. Implementation validation tasks (e.g., print-area UV island correctness in Phase 4) are tracked separately in Section 8.11 and Appendix B.
- Define repository conventions: Git repository at the **workspace root** with a CI workflow, Vercel Root Directory **`source-code/`** (Approved — P9), folder layout for the app in `source-code/` following the proposed module structure in Section 8.10, naming, and branches/commit style.
- Prepare the 3D asset specification and the **Zod** manifest schema draft (Approved — Decision D13).
- Collect/verify licensing requirements for fonts, HDR environments and any textures. Do not treat any 3D asset or export as production-certified.
- **Exit criteria:** PRD approved (Draft v1.5 includes the Phase 1 architecture decisions, Phase 2 UI/UX specification, and approved Phase 3 plan P1–P9 with session/CSRF/retention clarifications); asset spec v0.1 and manifest schema draft documented; conventions recorded; approved architecture distinguished from open validation tasks.

### Phase 2 — UI/UX Design
- Information architecture and user flows for auth, dashboard, catalogue and editor — **recorded in Section 16**.
- Detailed screen and layout specifications for key screens: editor desktop layout (2D + 3D side by side with responsive fallbacks), mobile view-first layout, dashboard, catalogue/model selection and settings — **recorded in Section 16**.
- Design tokens: temporary colour palette, typography, spacing, component inventory and states (loading/empty/error) — **recorded in Section 16; contrast and licence verification pending**.
- **Validate the provisional 2D engine (Decision D1):** build a small throwaway prototype (not production code) with Fabric.js covering image add/move/resize/rotate, text creation/editing, reorderable layers with hide/lock, JSON serialization + reload, and transparent PNG export. Confirm Fabric.js as the final engine or document blocking issues and request approval to fall back to Konva.js.
- **Exit criteria:** approved UI/UX specification (Section 16) and validated design tokens; 2D engine prototype completed and its outcome (Fabric.js confirmed, or Konva.js fallback approved) recorded in Appendix B.

### Phase 3 — Project Setup
- **Repository, CI and deployment root (Approved — P9):** initialise the **Git repository at the workspace root**; add a **CI workflow** (typecheck, lint and tests) at that root; configure the **Vercel** project with **Root Directory `source-code/`**. This is an approved setup requirement only and has not been executed by this PRD update.
- Initialize the application in `source-code/` as a **single Next.js application** (Approved — Decision D6) with the module structure in Section 8.10 (Next.js + React + TypeScript + Tailwind, `modules/*`, `server/services`, `server/storage`, `server/auth`, `shared/`), targeted for **Vercel** hosting (Approved — Decision D3).
- Configure linting, formatting, type checking, test tooling, environment variable handling; add **Zod** (Approved — Decision D13) and shared schema modules and only the approved P4 non-auth dependency set (Section 7.1).
- Set up **Prisma** (Approved — Decision D2) with the initial migration applied to **Neon PostgreSQL** for dev/prod (pooled runtime URL, direct migration URL) and a local PostgreSQL for development. The initial schema uses UUID primary keys and relationships (P1/P5), normalised `textures`, no `print_areas` table, immutable append-only `design_configurations`/`exports`, mutable `sessions` (`token_hash` unique, `expires_at`, `revoked_at`, `created_at`, `updated_at`) and the internal P7 rate-limit table.
- Configure the **two Cloudflare R2 buckets per environment** (public catalogue bucket; private user bucket — Approved — P2/D3/D9), credentials and CORS for browser uploads and signed reads, **behind the S3-compatible storage abstraction**; add an upload/download smoke test that confirms private objects are not reachable via public URLs.
- **Seed and asset-upload scripts (Approved — Decision D14):** add Prisma seed data for categories, the T-shirt model/version, materials and normalised textures, and an asset-upload script (with Zod manifest validation) for shared catalogue assets placed in the public catalogue bucket. No admin UI in the MVP.
- **Implement the approved custom authentication (P3, resolving D4):** `POST /api/v1/auth/register` → `server/auth` registration service → Prisma (creates no session and uses no Auth.js package), plus the approved custom routes in Section 8.3 (`POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/session`, `GET/PATCH /api/v1/me`, `PATCH /api/v1/me/password`, `PATCH /api/v1/me/preferences`). Implement token hashing, fixed seven-day expiry, revocation/rotation, session/CSRF cookie controls, CSRF HMAC key management and password-change outcomes per Section 8.7; verify Argon2id in the actual Vercel runtime or apply the approved bcrypt fallback; implement the Neon-backed rate limiter (P7) and P8 initial limits. Keep session access behind `requireUser()`/ownership helpers. Do not implement automatic session deletion in Phases 3–6.
- Implement the `GET /api/health` endpoint and confirm the repository CI workflow runs typecheck, lint and tests (P9).
- **Exit criteria:** app runs locally and on a Vercel dev deployment with Root Directory `source-code/`; Neon migrations apply cleanly; seed and asset-upload scripts run against dev Neon/R2; two-bucket R2 upload/download passes through the S3-compatible adapter; private-object accessibility check passes; registration and custom login/logout/session/password-change flows pass security checks (token hash only, cookie flags, CSRF, fixed seven-day expiry, revocation/rotation, rate limits); CI workflow passes; D4 outcome remains recorded in Appendix B and no Auth.js package is present.

### Phase 4 — 3D T-Shirt Viewer
- Obtain or model the first T-shirt GLB (human-verified, licensed) following the asset spec.
- Implement R3F viewer: model loading, camera controls, lights/environment, shadows, preset views, reset, loading/error states.
- Implement manifest parsing/validation with the shared **Zod** schema (Decision D13) and material slot listing.
- **Validate print-area UV islands (Approved architecture — Decision D8; validation pending):** using the **real T-shirt GLB and print test textures** (grid, arrows, numbered/text patterns), verify in the 3D viewer and the full 2D→3D pipeline that artwork lands on the correct UV island with correct orientation, flip, scale and seam placement, and without unintended stretch. Record the outcome in Appendix B. If validation fails, document the failure and propose a revised UV/manifest approach for approval before proceeding.
- **Finalize 3D and print budgets (Decision D5):** load the first real T-shirt model on target devices, measure triangle count, file size, preview texture memory, frame rate and print-panel sharpness. Using the medium-budget initial target as the starting point, lock triangle limits, texture sizes, compression settings (geometry and textures; Draco/Meshopt, KTX2/Basis) and print-area resolution standards; update Sections 8.4, 8.5, 13.6 and Appendix B with the finalized values.
- **Exit criteria:** T-shirt loads reliably, rotates/zooms smoothly, colours can be switched per slot on the model; print-area UV validation outcome recorded (pass, or documented failure with approved next step); finalized asset budgets documented in this PRD and enforced in asset review.

### Phase 5 — T-Shirt Customization
- Colours per material slot, basic fabric/material presets for tees.
- Panel/print-area texture binding (static test artwork first), front/back panel switching.
- **Exit criteria:** changing colour/material and applying a test texture updates the 3D view live and persists in editor state.

### Phase 6 — 2D Design Editor
- Integrate the confirmed 2D canvas engine (Fabric.js unless the Phase 2/3 prototype rejects it) with the panel model (manifest-driven, front/back for the T-shirt) and `editor-core`.
- Implement `editor-core` with **Zustand** (Approved — Decision D7): persisted serializable design state in the store; transient 3D scene/camera state kept local to `editor3d`; undo/redo; manual Save orchestration and unsaved-changes state.
- Implement image upload (presigned direct PUT to private R2 via the storage adapter; short-lived signed GET URLs only; CORS verified for canvas export), text, shapes, transforms, layers, undo/redo, canvas zoom.
- Implement live offscreen panel render to the 3D print-area texture (local sync through `editor-core`; debounced during drag, committed on interaction end).
- Implement auth integration with the approved custom database sessions (P3): registration and login/logout/session/account routes, dashboard, project save/load/duplicate/delete, and the session-expiry/re-authentication UX using the custom login endpoint.
- **Manual Save only (Approved — Decision D12):** explicit Save writes a new design configuration; leaving with unsaved changes shows a confirmation warning; **no autosave** in the MVP.
- **Thumbnails (Approved — Decision D11):** generate a 3D snapshot on save for the project thumbnail; on 3D failure/unavailability use a panel-preview fallback; upload to the private user bucket key `users/{userId}/projects/{projectId}/thumbnail.webp` and attach `thumbnail_storage_key`; show in dashboard via signed URL.
- **MVP exports (Approved — Decision D10):** generate panel PNG, 3D snapshot and spec PDF in the browser; upload to the private user bucket (`users/{userId}/exports/{projectId}/{exportId}/{safeFilename}`); store export metadata in PostgreSQL; offer short-lived signed downloads. Label files as design previews, not production-certified outputs.
- **Exit criteria:** a user can register through the dedicated registration flow, design front and back of a T-shirt, see it in 3D, manually save (with unsaved warning and no autosave), reopen with identical state, see the project thumbnail in the dashboard, and export files stored privately with metadata recorded (verified by tests: save/reload round-trip, forced thumbnail fallback, export download via signed URL, private assets not publicly accessible).

### Phase 7 — Pants Customization
- Create/verify assets for jeans, cargo pants and joggers (with manifests and fabric textures).
- Extend fabric/colour presets for bottom-wear; add any manifest capabilities needed.
- Validate that the editor adapts to these garments without category-specific hacks.
- **Exit criteria:** at least two pants categories are customizable (colour/fabric, and print areas where defined) and savable.

### Phase 8 — Complete Outfit Builder
- Allow a project (or linked set of projects) to combine tops and bottoms into one outfit view — multiple garments in a scene with consistent scale/lighting.
- Outfit-level save/load and a combined preview/export snapshot.
- Add remaining initial categories (hoodies, shirts) to complete the initial catalogue coverage.
- **Exit criteria:** user can compose a top + bottom outfit, customize each, save and view/export the combined preview.

### Phase 9 — Advanced Features
- Expanded fabric library and controls; added panels/areas; text improvements.
- GLB export with baked design (if validated as feasible), saved design history/versions, small template gallery if time allows.
- Performance tuning (LODs, texture compression, asset preloading).
- **Exit criteria:** prioritized Post-MVP backlog items delivered and documented.

### Phase 10 — Testing and Deployment
- Full test pass: unit, integration, and E2E flows (auth, create/edit/save/export).
- Cross-browser and responsive verification; accessibility checks.
- Security review (authz, uploads, headers), performance audit, production environment configuration, and verification of session/CSRF/rate-limit configuration.
- Production deployment, monitoring/logging basics, backup/restore plan, and a launch checklist.
- **Session-retention/purge policy (future operational requirement — Phase 10, before production launch):** define and obtain founder approval for the policy required by Section 8.7 — retention windows for expired/revoked sessions, purge mechanism, safe deletion criteria (never delete active sessions; only expired/revoked rows), handling of optional metadata, backups/restores and purge monitoring. This is policy documentation only; no purge job or automatic session deletion is authorised or implemented now. Authentication must remain correct even if expired/revoked rows are retained.
- **Exit criteria:** production URL live with backups, documented rollback, known-issues list published, and the session-retention/purge policy defined and approved (implementation only as approved; no automatic deletion before approval).

---

## 12. MVP Requirements

The MVP is the **first working version**: a user can create an account, customize a T-shirt (front and back) with images, text, colours and a basic fabric, preview it in live 3D, save/reopen projects, and export results. MVP = Phases 1–6 plus essential Phase 10 checks for launch quality.

### 12.1 Must-Have (MVP)

| Area | Requirement |
| --- | --- |
| Authentication | Secure registration through the dedicated server-side flow (`POST /api/v1/auth/register` → `server/auth` service → Prisma; creates no session); custom database-backed login/logout/session persistence (`POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/session`; Approved — P3, resolving D4): only SHA-256 token hash stored, fixed seven-day absolute expiry, `revoked_at`/rotation, secure cookie/CSRF controls; protected dashboard/editor |
| Dashboard | Project list with thumbnails (3D snapshot, panel-preview fallback), open, rename, duplicate, delete; account basics |
| Catalogue | At least one active T-shirt model (front + back print areas); category browsing structure ready for more; catalogue seeded via seed scripts + asset-upload script (no admin UI in MVP — Decision D14) |
| 3D viewer | T-shirt GLB loads; orbit rotate; zoom; pan; front/back/side/reset preset views; studio lighting; shadow; loading/error handling |
| Colours | Change base colour for designated slots; curated palette + custom hex; immediate 3D update |
| Fabric | At least 2–3 basic fabric/material presets for T-shirts |
| 2D editor | Front and back panels; image upload; text tool; simple shapes (rectangle/ellipse, required MVP functionality); move/resize/rotate; layers (reorder, hide, lock, delete); undo/redo |
| 2D→3D sync | Artwork changes update the 3D print areas live |
| Projects | Manual Save only (explicit Save button + unsaved-changes warning; **no autosave in MVP** — Decision D12); named project; reload restores garment, panels, layers, colours, fabrics exactly; project state validated with Zod (Decision D13) |
| Thumbnails | Generated on save from a 3D snapshot; panel-preview fallback when 3D fails/unavailable; stored privately in R2 and shown via signed URL (Decision D11) |
| Assets | Upload with type/size/dimension validation (initial caps 10 MB and 4096×4096 px — P8); direct presigned upload to the private user R2 bucket; short-lived signed GET URLs only (never public URLs; P2/D9); asset reuse within the user's account; 2D canvas loads images with CORS for export |
| Exports | Panel PNG (transparent, print-resolution), 3D snapshot PNG, design spec PDF — generated in the browser, uploaded to private R2, recorded in the PostgreSQL `exports` table, downloaded via short-lived signed URL; labelled design previews, not production-certified (Decision D10) |
| Validation & state | Zod schemas for API inputs, `design_state` and garment manifests; Zustand store in `editor-core` with transient 3D scene/camera state kept separate (Decisions D7, D13) |
| Responsive | Editor usable on desktop; at least viewable/previewable on mobile with basic touch controls |
| Quality | Type checks/lint pass, core unit/E2E tests for auth/projects/editor state/sync logic, documented setup and run instructions |

### 12.2 MVP-Stretch (not required for the first working version; include without threatening the core MVP)

- Password reset (designed in Section 16.9.4; implementation required before public launch; email delivery provider not chosen yet).
- Optional second T-shirt model or one additional category asset.
- SVG upload with sanitisation and validation.
- Optional letter spacing and text stroke, subject to implementation feasibility.

> Email verification is not an MVP or MVP-stretch item. Founder decision Q3 defers the email verification UI and flow to a later authentication/email phase, with no committed delivery phase; it is not classified as a committed Future roadmap item.

### 12.3 Explicitly Out of MVP

- Hoodies, shirts, jeans, cargo pants and joggers as finished editable garments (planned in Phases 7–8; only T-shirts are required for MVP).
- **Autosave / periodic draft save** (Post-MVP; MVP uses manual Save with an unsaved-changes warning — Decision D12).
- Outfit builder, shoes/caps/bags, cloth simulation, sewing pattern editor, production/manufacturing exports, collaboration/realtime, social login, payments/subscriptions, native mobile apps, GLB export with baked designs, admin dashboard UI (seed scripts and asset-upload scripts suffice — Decision D14), server-side export generation, public URLs for private user assets.

---

## 13. Non-Functional Requirements

### 13.1 Performance

- Catalogue pages and dashboard should feel instant on typical broadband: target initial route JS reasonable for a Next.js app and catalogue thumbnails optimised (WebP/AVIF).
- API p95 response time target under 500 ms for standard JSON endpoints under normal load (excluding file transfers).
- Saves of design state should complete in under ~1 second for typical layer counts (tens of layers per panel).
- 3D asset download target: first T-shirt model ideally ≤ 5–8 MB compressed (geometry + preview textures), with high-res print textures generated client-side as needed.

### 13.2 Scalability

- Stateless application layer (sessions in DB/cookies) so multiple instances can run behind a load balancer when hosted.
- Asset delivery scales through object storage/CDN independent of app servers.
- Database uses connection pooling (provider pooler or ORM pool) suitable for serverless hosting.
- Storage and data model support growing catalogue with versions and per-category asset packs; no code changes for new categories.

### 13.3 Security

- Requirements in Section 8.7 are mandatory (hashing, sessions, CSRF, authorization, validation, upload controls, rate limiting, security headers, secrets management).
- Dependency vulnerability checks as part of maintenance.
- Regular backups of the database; documented recovery steps.

### 13.4 Responsiveness

- Desktop (≥ 1280 px): 2D editor + 3D preview side by side with collapsible side panels; at 1024–1279 px the Split workspace remains available with side panels collapsed to rails or opened as overlay drawers and no fixed pane minimum widths (Section 16.10.2).
- Tablet (768–1023 px): single-pane workspace with a `2D | 3D` toggle; Tools/Layers and Design/Properties open as slide-over drawers; no Split mode in this range. Touch support for 2D and 3D views.
- Mobile (< 768 px): view-first experience; full layer editing is not available. 3D preview with touch rotate/zoom and a read-only 2D panel preview; Save is offered only when unsaved changes exist. Catalogue and dashboard fully responsive. (Full feature parity on phones is not an MVP requirement.)
- All interactive targets meet WCAG 2.2 AA minimum sizes; touch/mobile controls provide at least 44×44 px effective hit areas (Section 16.10.1); no horizontal page overflow.

### 13.5 Browser Compatibility

- Support current and previous major versions of Chrome, Edge, Firefox and Safari (desktop), plus Chrome on Android and Safari on iOS (current major).
- Requires WebGL 2 for the 3D editor; detect unsupported browsers/GPUs and show a clear fallback message with 2D editing still available.
- Graceful handling when hardware acceleration is disabled.

### 13.6 3D Rendering Performance

- Target interactive frame rate: ~30–60 FPS on mid-range integrated GPUs for a single garment model; accept lower on low-end phones with quality reductions.
- Asset budgets (**medium budgets as the initial target — not a final fixed specification**; Decision D5). Starting numbers: single T-shirt ~50k–100k triangles; preview panel textures ~2048×2048; GPU texture memory for preview ≤ ~256 MB; print-area export resolution provisionally ~300 DPI at physical print size for exports, capped at ~4096 px on the long edge; geometry compression (Draco/Meshopt) and texture compression (KTX2/Basis) enabled with fallbacks where supported. **Final values** for triangle counts, texture sizes, compression settings and print-resolution standards are locked in Phase 4 after the first T-shirt model is tested on target devices, then recorded in Sections 8.4, 8.5, 13.6 and Appendix B and enforced in asset review.
- Avoid per-frame allocations and unnecessary texture regeneration.
- Debounce/throttle texture regeneration during drag operations; dispose GPU resources on unmount.
- Pixel ratio capped (e.g., `Math.min(devicePixelRatio, 2)`); shadows configured efficiently (contact shadow or single shadow-casting light).
- Use compressed textures/geometry where supported with fallbacks.

### 13.7 Accessibility

- Accessibility design target: **WCAG 2.2 AA** for all user-facing surfaces (Section 16.10.1). All requirements in this section remain mandatory.
- Keyboard-accessible primary flows (navigation, forms, project actions); visible focus states.
- Semantic HTML, labelled form controls, colour contrast meeting WCAG 2.2 AA for UI text.
- Colour pickers include text/numeric input alternatives (hex field) rather than relying on visual selection alone.
- Canvas/3D interactions have keyboard and control-button alternatives: view presets, reset, zoom buttons and numeric transform fields; when the 3D viewport is focused, arrow keys orbit in small increments and `Reset`/`Home` returns to the default view (Section 16.10.1).
- Status, selection, errors and save states use text/icons in addition to colour; targets meet WCAG 2.2 AA minimum sizes and touch/mobile controls provide at least 44×44 px effective hit areas (Section 16.10.1).

### 13.8 Maintainability

- TypeScript strict mode; no unexplained `any` at module boundaries.
- Feature modules with clear ownership boundaries (Section 8.2); shared validation schemas used by client and server.
- Small, focused components; comments only where intent is not obvious; shortcuts/limits documented with a comment stating when to upgrade.
- Every non-trivial logic path (schema validation, save/load round-trip, sync scheduling) has at least one automated test.
- Documentation kept current: PRD, setup README, asset specification, API overview, decisions log.

### 13.9 Reliability and Data Safety

- Saving is explicit and confirmed; failed saves surface a clear error and never show a false success.
- Project data is never overwritten by a failed or empty state without validation.
- Database backups and object storage lifecycle/backup policies configured before launch.
- Session retention/purge follows only an approved Phase 10 policy (Section 8.7); no automatic session deletion is implemented in Phases 3–6 and active sessions are never deleted by any purge.

---

## 14. Future Enhancements

This section lists **Future** enhancements only: long-term/exploratory items not scheduled in the current roadmap. Items already scheduled in Phases 7–9 are **Post-MVP**, not Future, and are listed in Section 16.11.3; a feature is never classified as both.

| Enhancement | Description | Notes / dependencies |
| --- | --- | --- |
| Advanced sewing pattern editor | 2D pattern pieces with seams, dart/pleat modifications, custom panel generation | Requires parametric garment or pattern engine; far beyond MVP |
| Realistic cloth simulation | Drape, wrinkles, bending, body-pose response using cloth physics or baked simulation data | Heavy GPU cost in browser; usually requires pre-baked or simplified approaches for web |
| More garment categories | Dresses, jackets, activewear, kidswear, uniforms, etc. (beyond the Phase 7–8 categories) | Follows asset pack + manifest process |
| Footwear and accessories | Sneakers, caps, bags/backpacks, and other customizable products | Complex UV/material slot layouts; same platform architecture |
| Professional production exports | CMYK colour conversion, DPI/bleed checks, layered print files, tech packs, bill of materials, printable sewing patterns | Requires print production expertise and validation; no unverified claims |
| Advanced fashion design tools | Template marketplace, AI-assisted layout suggestions, virtual try-on on avatars, collaboration/sharing links | Evaluate value and cost before committing; saved design history/versions and a small template gallery are scheduled separately as Post-MVP (Phase 9) |
| Teams/organisations and comments | Account and collaboration expansion features | Only with demand |

---

## 15. Risks and Technical Challenges

| # | Risk / challenge | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- | --- |
| R1 | **3D garment modelling quality** — realistic garment shapes are time-consuming; poorly modelled assets undermine the whole product | High | High | Start with one high-quality T-shirt asset; set a clear asset spec; human review in editor; consider licensed base assets with verified reuse rights; keep placeholder assets clearly labelled |
| R2 | **UV mapping complexity** — artwork distorting, stretching, wrapping into seams or overlapping UVs | High | High | Standardize dedicated print-area UV islands per garment; validate UVs in Blender and in the viewer; keep print areas simple in MVP; document UV bounds in manifest and test with grid test textures |
| R3 | **2D-to-3D synchronization** — lag, blurry textures, wrong orientation/flips, memory leaks | Medium–High | High | Use print-area UV islands for predictable mapping; debounce texture updates during drag; dispose old textures; cap preview texture size; test explicit test patterns (arrows/text) for orientation; document coordinate conventions once |
| R4 | **Fabric simulation expectations** — users may expect drape/wrinkles; true real-time cloth simulation is expensive and complex | Medium | Medium | Scope clearly: MVP is PBR material preview, not simulation; communicate through UI wording; use normal/roughness maps and lighting to improve realism |
| R5 | **Browser performance** — low-end laptops/phones, weak GPUs, WebGL context limits, large textures | High | Medium–High | Enforce triangle/texture budgets; use compressed assets (Draco/Meshopt, KTX2); cap pixel ratio and shadow cost; lazy-load the 3D module; detect WebGL2 and degrade gracefully; measure FPS in Phase 4 |
| R6 | **Large asset storage and delivery costs** — GLBs, high-res textures and user uploads grow quickly | Medium | Medium | Compressed delivery formats; asset versioning; private/public bucket separation; lifecycle rules for unreferenced uploads; CDN caching; quotas per user |
| R7 | **Asset licensing** — fonts, 3D models, HDR environments and textures may have restrictive licences | Medium | High (legal) | Maintain a licence register; prefer original CC0/public-domain assets; verify before adding to repository/storage; avoid copying competitor branding/content |
| R8 | **Scope creep across many categories** | High | Medium | Strict MVP (T-shirt only); phase gates; new categories only as assets become verified; out-of-scope list enforced |
| R9 | **AI-generated code quality and outdated library APIs** | Medium | Medium | Review every diff; consult current docs; enforce type checks/tests; small scoped tasks; explicit "what was not verified" reporting |
| R10 | **Security mistakes in uploads/authz** | Medium | High | Centralized auth helpers, ownership checks, upload validation, rate limiting, security review in Phase 10; tests for unauthorized access |
| R11 | **Design schema evolution** — saved projects may break when editor features change | Medium | Medium | `schema_version` on design state with migration functions; round-trip tests for old fixtures; pin garment model versions per project |
| R12 | **Hoster/serverless limits** — request size/time limits on file uploads and exports (Vercel hosting approved — Decision D3) | Medium | Medium | Use presigned direct-to-R2 uploads so binaries never pass through Vercel functions; keep API handlers short; use Neon pooled connections; verify function limits and timeouts during Phase 3 and move any long-running work to a background worker later |
| R13 | **Mobile editing usability** — small screens and touch gestures on canvas/3D | Medium | Medium | Responsive layouts with view-first mobile approach; large touch controls; test on real devices; accept reduced editing feature set on mobile |

---

## 16. Phase 2 UI/UX Specification

**Status:** Approved and recorded (founder decisions Q1–Q6; PRD Draft v1.5 retains the Phase 2 specification approved in v1.3–v1.4). This section is the UI/UX design contract for Phases 3–6. No application code, UI components, prototypes or packages were created as part of this specification. Decisions D1–D14 are preserved; D4's approved custom-session outcome is recorded in Appendix B and does not change the Phase 2 UI/UX contract. Scope labels: **MVP**, **MVP-stretch**, **Post-MVP**, **Future** (definitions in Section 16.11 and Appendix B).

### 16.1 Founder Decisions and Corrections Recorded

| ID | Decision | Recorded outcome | Implementation note |
| --- | --- | --- | --- |
| Q1 | Theme preference persistence | **A — account-synced theme preference for signed-in users, with device persistence as fallback** | `users.theme_preference` is nullable (`light` \| `dark`); signed-in changes apply immediately and sync through an authenticated preferences endpoint; sync failure keeps the local change with a non-blocking error. Guests/signed-out users and pre-profile load use device persistence, then Light default. |
| Q2 | Mobile editor actions | **A — view-first mobile editor with Back, project name, Save when unsaved changes exist, Export, and theme/account menu; no layer editing** | Save is shown as an available mobile action only when the project has unsaved changes; when clean it is omitted. Export modal remains available; Panel PNG and Spec PDF work, and 3D snapshot is available only when 3D is ready. |
| Q3 | Email verification UI | **A — defer email verification UI to a later authentication/email phase** | No verification screens are specified in this phase. Password reset screens remain designed here and must ship before public launch. No email provider is selected by this proposal. |
| Q4 | Project details and export history | **A — keep details and export history inside the `/dashboard` Details & exports drawer; no separate project-detail route** | `/dashboard/projects`, `/dashboard/projects/[projectId]` and any equivalent project page are not MVP routes. |
| Q5 | Branding, legal and support content | **A — use temporary branding and omit legal/support links until genuine content is supplied** | Temporary typographic wordmark and Atelier Ink palette (subject to contrast verification). Final logo/brand assets, Privacy Policy, Terms and support contact are pre-launch dependencies. No fake or dead links. |
| Q6 | Recording this specification | **A — approve recording the corrected Phase 2 specification in the PRD** | Recorded in this Section 16 and reflected in the TOC, status, accessibility/responsive requirements, data fields, Appendix B and Change Log. |

**Final corrections applied to v1.1:**

1. **Component scope (Section 16.8):** MVP-required components are separated from reusable/supporting primitives and non-MVP components (MVP-stretch/Post-MVP/Future/deferred); only Section 16.8.1 is an MVP deliverable.
2. **Session-expiry cross-reference (Section 16.9.5):** corrected to point to Section 16.9.12 (and the export/upload edge in Section 16.9.13).
3. **Export source metadata (Section 16.5.8, Section 16.9.10, PRD Sections 8.3, 8.5, 8.9.6 and 9.2):** each export records `source_type` (`saved` | `unsaved`) plus the relevant saved design configuration/version or unsaved-state identifier.
4. **Responsive table (Section 16.10.2 and PRD Section 13.4):** repaired for consistency; tablet 768–1023 px is explicitly single-pane only, while desktop/smaller-desktop Split behaviour uses collapsed rails/overlays and adaptive fallback.
5. **Mobile Save (Sections 16.1, 16.6.2, 16.9.8, 16.10.2 and 16.11.1):** Save is presented as an available mobile action only when unsaved changes exist.
6. **Consistency audit (Section 16.12):** routes, terminology, feature scope and cross-references audited across this section and the updated PRD sections.

**Post-audit corrections applied in v1.4:** scope reclassifications (Section 16.11; SVG and letter spacing/stroke MVP-stretch only, simple shapes baseline MVP, email verification deferred with no committed phase, Post-MVP separated from Future); dedicated immutable `design_configurations` rows and timestamp exceptions (Sections 8.9.2, 8.9.5, 9–9.3); keyboard orbit required consistently (Sections 6.3, 13.7, 16.6.4, 16.6.9, 16.10.1, 16.11.1); touch effective hit areas ≥44×44 px even for 40 px visual controls (Sections 16.7.4, 16.8.1, 16.10.1–16.10.2); and Section 5.5 touch support aligned with tablet/mobile requirements. D1–D14 remain unchanged.

**Consistency wording applied in v1.5 (UI/UX behaviour unchanged):** login, registration follow-up and re-authentication now reference the approved custom database-backed session endpoints (`POST /api/v1/auth/login`, `/register`, `/logout`, `/session` — P3) instead of Auth.js; private storage wording uses the separate private user R2 bucket (P2); the Security settings note records the approved P3 password-change cookie-delivery outcome. Q1–Q6, screen layouts, routes, accessibility and scope decisions are unchanged.

### 16.2 Design Direction and Principles

**Approved direction — Hybrid: Professional SaaS + Creative Design Studio.**

| Surface | Feel | Key traits |
| --- | --- | --- |
| Public pages, auth, catalogue, dashboard, settings | Calm premium SaaS | Warm-neutral surfaces, white cards, restrained cobalt accent, thin borders, restrained shadows, clear hierarchy and generous page spacing |
| Editor workspace | Professional creative studio | Denser controls, docked/collapsible panels, compact typography and spacing, inspector-driven editing, maximum space for canvas and 3D garment, flat borders over shadows |
| Canvas / 3D content | Content first | Neutral surrounds so artwork and garment colours are judged accurately; no decorative chrome over the garment |

**Principles applied to every screen**

1. Usability, hierarchy, accessibility and consistency come before animation or decoration.
2. One design system: shared semantic tokens, typography, spacing, radii, icons and component primitives. The editor changes density only, not visual language.
3. No generic AI-generated aesthetics: no purple gradients, glassmorphism, floating orbs, pill-shaped content cards, emoji icons, fake statistics, fake testimonials or unnecessary motion.
4. Category-neutral UI: categories, model cards, panel tabs, view controls, material slots and property controls render from manifest/data. No T-shirt-only UI branches.
5. Honest product language: 3D is a visual design preview; exports are design files/previews, not production-certified manufacturing outputs.
6. Complete Light and Dark parity; **default Light**, manual switching. No System-following option appears in MVP.
7. Desktop-first editor with responsive fallbacks; no impossible fixed pane widths.
8. UK English in UI copy: **Colour**, **Catalogue**, **Customise**, plus UK spellings such as behaviour, centre, licence and organisation. Fixed route identifiers such as `/catalog` remain unchanged.

### 16.3 Application Sitemap (Information Architecture)

| Route | Access | Purpose | MVP status |
| --- | --- | --- | --- |
| `/` | Public | Landing page; explains the product and routes to catalogue/auth | **MVP** |
| `/catalog` | Public | Browse active product categories | **MVP** (T-shirts only initially) |
| `/catalog/[categorySlug]` | Public | Browse active garment models for a category, view selected-model details inline, start a project | **MVP** |
| `/login` | Guest only | Sign in via the approved custom database-backed session flow (P3); signed-in users redirect to `/dashboard` | **MVP** |
| `/register` | Guest only | Create an account through the separate secure registration flow | **MVP** |
| `/forgot-password` | Guest only | Request password reset instructions | **MVP-stretch** — designed now, implemented before public launch |
| `/reset-password` (token query) | Guest only | Set a new password from an emailed token | **MVP-stretch** — designed now, implemented before public launch |
| `/dashboard` | Signed in | Project list, project management, simple usage counts and in-page Details & exports drawer | **MVP** |
| `/editor/[projectId]` | Signed in, owner | Full-viewport 2D/3D design workspace | **MVP** |
| `/settings` | Signed in | Profile, Security and Appearance (theme) preferences | **MVP** |

**Not routes in this specification**

- **No `/dashboard/projects` or `/dashboard/projects/[projectId]`.** Project management, project overview and export history live within `/dashboard` (and its Details & exports drawer).
- **No separate model-detail route.** Model selection and its detail panel live on `/catalog/[categorySlug]`.
- No admin UI, template gallery, outfit builder, try-on, billing or social-login routes in MVP.
- System states (not navigation destinations): 404 not-found, access-denied rendered as not-found without revealing other users' resources, route error boundary and session-expired handling.

**Path spelling note:** Route paths keep `/catalog` and `/catalog/[categorySlug]` as fixed identifiers; visible UI labels use **Catalogue**.

### 16.4 Navigation Structure and Page Hierarchy

#### 16.4.1 Public header — landing, catalogue, model selection

```
[Wordmark → /]        Catalogue                         [Theme toggle]   Log in   [Create account]
```

- Left: typographic wordmark `3D-Clothing-Studio` → `/` (temporary branding until final logo assets are supplied).
- Links: `Catalogue` → `/catalog`.
- Right: **ThemeToggle** (Light/Dark icon button with accessible label/tooltip), `Log in` (secondary action), `Create account` (primary action).
- **Signed-in variant:** `Dashboard` link plus avatar menu (`Dashboard`, `Settings`, `Log out`); no Log in/Create account actions.
- Mobile (`< 768 px`): wordmark, ThemeToggle and menu button; links move into a slide-over navigation sheet.
- Public header is not shown inside the editor.

#### 16.4.2 Authentication pages — `/login`, `/register`, `/forgot-password`, `/reset-password`

- Minimal header: wordmark on the left, ThemeToggle on the right. No public navigation or app sidebar.
- Centred authentication card; cross-links only between relevant auth screens.
- Focus moves to the page heading or form-level error alert after submission errors.

#### 16.4.3 Signed-in application shell — `/dashboard`, `/settings`

```
┌───────────────────┬──────────────────────────────────────────────────────────┐
│ [Wordmark]        │ Top bar: Page title / breadcrumb      [Theme toggle] [Avatar ▾] │
│                   ├──────────────────────────────────────────────────────────┤
│  Dashboard        │                                                          │
│  Catalogue        │                    Page content                          │
│  Settings         │                                                          │
│                   │                                                          │
└───────────────────┴──────────────────────────────────────────────────────────┘
```

- **Left sidebar (≈ 232 px, desktop ≥ 1024 px):** `Dashboard`, `Catalogue` (→ `/catalog`), `Settings`. Active item is indicated by accent tint, border/indicator and font weight (not colour alone).
- **Top bar:** page title or contextual heading on the left; ThemeToggle and avatar menu on the right. Avatar menu contains `Dashboard`, `Settings` and `Log out`.
- **Below 1024 px:** sidebar becomes a slide-over drawer opened by a menu button in the top bar; focus is trapped and returned on close.
- `Catalogue` leaves the app shell and opens the public catalogue page with the signed-in public header.
- Editor does **not** use this shell.

#### 16.4.4 Editor shell — `/editor/[projectId]`

- Full-viewport studio workspace with no application sidebar.
- Single top toolbar with back navigation, project name, undo/redo, save status, Save, Export and an account/overflow menu containing Theme (Light/Dark), Dashboard, Settings and Log out.
- Theme remains available in the editor through the overflow menu; Settings → Appearance is the full preference screen.

#### 16.4.5 Page hierarchy and breadcrumbs

```
Public flow:   /  →  /catalog  →  /catalog/[categorySlug]  →  /login | /register  →  /editor/[projectId]
Auth flow:     /login ↔ /register;  /login → /forgot-password → /reset-password → /login
App flow:      /dashboard → /editor/[projectId]
               /dashboard ⇄ /settings (sidebar);  Details & exports drawer (within /dashboard, not a route)
```

- Breadcrumbs appear on model selection (`Catalogue / [Category name]`) and anywhere section hierarchy is needed.
- The editor uses `← Dashboard` plus the editable project name instead of breadcrumbs.
- Mobile breadcrumbs collapse to a back button.

### 16.5 Screen-by-Screen Specifications

#### 16.5.1 Landing page — `/`

**Purpose:** Explain the product honestly and route visitors to the catalogue or registration.

**Layout and content**

1. **Hero:** display headline (Instrument Serif accent), short factual supporting paragraph, primary `Start designing` → `/catalog`, secondary `Create account`; signed-in visitors see `Go to dashboard` as the secondary action. Right-hand visual is a real editor/garment preview image once assets exist; until then, a neutral styled product placeholder — no fake live 3D on the landing page.
2. **How it works:** four steps — Choose product → Add artwork in 2D → Preview in live 3D → Save and export.
3. **Active categories strip:** generated only from active categories (T-shirts at MVP). No disabled, fake or "coming soon" category tiles. If none exist, the strip is hidden.
4. **Capability highlights:** 2D editor, live 3D preview, colour/fabric controls, layers, private projects and exports — aligned with PRD scope.
5. **Scope and roadmap note:** neutral copy such as “More product types, including shoes, caps and bags, are planned for future phases.” plus the honest statement “3D previews are visual design previews; exports are design files and previews, not production-certified manufacturing outputs.”
6. **Closing CTA band** and **footer**: wordmark, short descriptor, Catalogue and auth/dashboard links, copyright. Legal/support links are added only when real pages exist (Q5).

**States:** static content; categories strip has a compact loading skeleton and hides gracefully if category data is unavailable. Category failure does not block the landing page.

**Scope:** MVP. No pricing, blog, testimonials, counters, fake logos or email-capture forms.

#### 16.5.2 Login and Registration — `/login`, `/register`

**Purpose:** Authenticate via the approved custom database-backed sessions (P3, resolving D4); create accounts through the approved separate registration flow.

**Layout:** Minimal auth header; centred card (max-width ≈ 420 px) on `--bg-canvas`; single column; mobile full-width with 16 px side margins.

| Screen | Fields and actions |
| --- | --- |
| **Login** | Email; Password with show/hide toggle; primary `Sign in`; link `Create account`; `Forgot password?` link shown **only when the reset flow is implemented and enabled** (no dead links before then) |
| **Register** | Display name (required, trimmed); Email; Password with show/hide toggle and visible requirements hint; Confirm password; primary `Create account`; link `Already have an account? Sign in` |

**Behaviour and states**

- Guest-only routes: signed-in users are redirected to `/dashboard`.
- Client validation on blur/submit; visible labels; correct `autocomplete` attributes (`email`, `current-password`, `new-password`, `name`).
- Submitting disables the button and shows a spinner; duplicate submissions are prevented.
- Field-level errors plus a form-level alert. Invalid login shows a generic “Email or password is incorrect.” Registration responses never reveal whether an email already exists.
- Rate-limit message explains to wait and retry.
- Password is never repopulated or echoed back after an error.
- Successful registration signs the user in through the approved custom login flow (`POST /api/v1/auth/login`) when available, or redirects to `/login` with a success notice; both lead to `/dashboard` or a validated same-origin `next` path. Registration itself creates no session.
- No social login buttons, “Remember me” or terms checkbox (until legal copy exists) in MVP.

**Scope:** MVP (login and registration).

#### 16.5.3 Forgot and reset password — `/forgot-password`, `/reset-password`

**Status:** **MVP-stretch** per PRD Sections 3.1 and 12.2 — screens are designed now; the flow must be implemented before public launch. The email delivery provider is **not chosen here**; it is an implementation decision in a later phase.

**Forgot password**

- Same auth card layout. Email field, primary `Send reset instructions`, link `Back to sign in`.
- Confirmation state always shows the same generic message: “If an account exists for that email, reset instructions have been sent.” It never reveals account existence.
- Loading, rate-limit and network-error states with retry.

**Reset password**

- Reached from the tokenised link. Fields: New password, Confirm new password, visible password rules hint; primary `Update password`.
- Success: clear fields, confirmation message, route to `/login` with a success banner.
- Invalid/expired token: clear explanation and `Request a new link` → `/forgot-password`.
- Weak password, mismatch, rate-limit and network errors use field-level and form-level alerts.

**MVP UI until live:** `/login` hides the `Forgot password?` link until the flow is implemented and enabled.

#### 16.5.4 User dashboard — `/dashboard` (project management + export history)

**Purpose:** The user's home for saved projects, project actions, export history and simple usage counts.

**Layout and content**

- Signed-in app shell.
- **PageHeader:** title `Dashboard`, short supporting line, primary `New design` → `/catalog`.
- **Usage summary:** a quiet line or compact text summary, not large KPI cards — “{N} projects · {N} uploaded assets” (PRD 3.2 simple counts). If counts are unavailable, show `—` without blocking the project grid.
- **Projects grid:** responsive grid of project cards with **4:3 thumbnails**.
  - Desktop ≥ 1280 px: 3 columns; 768–1279 px: 2 columns; below 768 px: 1 column (see Section 16.10.2 for the full breakpoint table).
  - Card content: 4:3 thumbnail (3D snapshot or panel-preview fallback; neutral placeholder on missing/broken thumbnail), project name, garment model name + pinned version, last-saved time/status and overflow menu.
  - Card primary action: open project in `/editor/[projectId]`. Card is reachable by keyboard with a visible focus ring.
- **Project overflow menu:** `Open in editor`, `Details & exports`, `Rename`, `Duplicate`, `Delete`.
- **No search, filter, sort, folders, tags, bulk actions or list-view toggle in MVP** — all Post-MVP (Section 16.11.3).

**Details & exports drawer/sheet (in-page, not a route — Q4)**

- Opened from `Details & exports`; right-side drawer on desktop/tablet, full-height sheet on mobile. Focus is trapped and returned to the trigger on close. Closing retains the `/dashboard` route.
- Shows larger 4:3 thumbnail, project name, garment model + version, last saved time, and project actions (`Open in editor`, `Rename`, `Duplicate`, `Delete`).
- **Exports list** (newest first): export type, filename, panel (if applicable), **source** (`Saved v{n}` from `source_type = saved` + `design_version`, or `Unsaved edits` from `source_type = unsaved`; the opaque `unsaved_state_id` is not displayed), size, created date and `Download` button. The source label makes saved/unsaved export provenance visible; details remain in metadata.
- Each download requests a fresh short-lived signed URL; per-row loading and error-retry states; expired links are regenerated transparently.
- Empty exports state: “No exports yet. Open the project in the editor to create one.” plus `Open in editor`.
- Errors: inline retry for export list; loading skeleton rows.

**Project actions**

| Action | Interaction and states |
| --- | --- |
| **Rename** | Dialog with prefilled text input; required, trimmed, max length from `shared/constants` (proposed 80 characters); inline validation; `Cancel` / `Save name`; pending state; failure keeps the dialog open and shows an error; success updates the card and shows a toast |
| **Duplicate** | Busy state on the card (“Duplicating…”); success adds a new copy and shows a toast with an `Open` action; failure shows an error and leaves the grid unchanged |
| **Delete** | Destructive confirmation naming the project: “This permanently deletes the project, its saved design and its export records. This cannot be undone.” Default focus on `Cancel`; `Delete project` danger button; pending/disabled state; failure keeps the dialog open with an error |
| **Open** | Navigates to `/editor/[projectId]`; 404/403 shows a not-found-style message, not another user's data |

**Screen states:** loading skeletons for summary and cards; empty state “No projects yet.” + short helper + primary `Browse catalogue`; load error banner with `Try again`; per-thumbnail fallback without blocking the grid; action failures as described above.

**Scope:** MVP except search/filter/sort/tags/folders (Section 16.11.3).

#### 16.5.5 Product category catalogue — `/catalog`

**Purpose:** Browse product categories that currently have active models.

**Layout and content**

- Public header; PageHeader `Catalogue` with one-line description.
- Grid of category cards: 4:3 image or neutral placeholder, category name, short description, active model count (e.g., “1 model”), and a clear `View models` affordance. The whole card links to `/catalog/[categorySlug]`.
- Grid: 3 columns ≥ 1280 px, 2 columns 768–1279 px, 1 column below 768 px.
- Data comes from active categories only; no disabled or fake future-category cards.

**States:** loading card skeletons; empty state “No categories are available yet.”; load error alert with `Try again`; thumbnail fallback.

**Scope:** MVP. Future product types appear here automatically as data when activated later.

#### 16.5.6 Garment model selection — `/catalog/[categorySlug]`

**Purpose:** Choose a garment model and start customising it — **without a separate model-detail route**.

**Layout and content**

- Public header; breadcrumb `Catalogue / [Category name]`; category heading and description.
- Only active models with an active version are listed.
- **Desktop:** two regions on the same route:
  - **Model collection:** responsive grid/list of model cards — 4:3 thumbnail, model name, short description, supported view labels and small default-colour swatches.
  - **Selected-model detail panel:** sticky beside the collection; larger 4:3 preview, description, supported view presets, panels/print areas from the manifest (e.g., Front, Back), default material/colour swatches, fabric preset names and primary `Customise`.
  - The first active model is selected by default; selecting another card updates the detail panel in place.
- **Mobile/tablet:** selecting a model opens the detail as an in-page bottom sheet/modal (no new route), with `Customise`; closing returns to the same scroll position.
- **Primary action `Customise`:**
  - Signed in: button shows loading with “Preparing your workspace…”, calls `POST /api/v1/projects { garmentModelId }`, then navigates to `/editor/[projectId]`. Duplicate clicks are prevented.
  - Guest: navigates to `/login` with a validated `next` returning to the same `/catalog/[categorySlug]` page with the selected model restored; after signing in, the user returns to the selected model and clicks `Customise` again (no silent project creation during sign-in).
- Small muted honesty note: “3D previews are visual design previews, not production-certified manufacturing files.”

**States:** loading skeletons; empty category “No models are published for this category yet.” + `Back to catalogue`; invalid/unknown category → 404 state; project-creation failure shown in the detail panel with `Try again`, no navigation; thumbnail fallback; 401 session expiry returns to login with return path (Section 16.9.12).

**Scope:** MVP. No search, filtering, comparison table, separate detail route or disabled future models.

#### 16.5.7 2D/3D editor workspace — `/editor/[projectId]`

**Purpose:** The core design environment: edit panel artwork in 2D, see it live on the 3D garment, customise colours/fabrics, save manually and export.

**Desktop-first, full-viewport studio layout; details in Section 16.6.**

- Entry renders the editor shell immediately; loading overlays cover only the parts still loading (project data, 2D workspace, 3D assets with progress).
- No dashboard sidebar; top toolbar only.
- Default workspace mode is **Split 50/50** (2D and 3D side by side) at desktop widths, with collapsible left and right panels; every toolbar action has an accessible control.
- **Error/load states:**
  - Project not found or not owned → not-found-style screen with `Back to dashboard`.
  - Project/manifest load failure → error state with `Try again` and `Back to dashboard`.
  - 3D load failure or WebGL unavailable → non-blocking 3D error card with `Retry` and `Continue in 2D`; 2D editing, Save, Panel PNG, Spec PDF and panel-preview thumbnails still work; 3D snapshot export is disabled with explanation.
  - Editor error boundary → `Try again` / `Reload project from last saved state` / `Back to dashboard`, warning that unsaved changes may be lost before reloading.
  - Session expiry → overlay per Section 16.9.12 (never unloads the tab or clears unsaved state).
- Unsaved changes use manual Save and the unsaved-changes dialog (Section 16.6.7 and Section 16.9.8).

**Scope:** MVP.

#### 16.5.8 Export and download — editor modal + dashboard export history

Single authoritative export UI specification.

**Entry points:** `Export` in the editor toolbar; export history in the dashboard Details & exports drawer.

**Export modal structure (dialog, `md`/`lg`)**

1. **Title:** `Export design`.
2. **Source-state panel (always visible, clearly distinguishes saved vs unsaved):**
   - **No unsaved changes:** neutral/success state — “Using saved version · last saved {time}”.
   - **Unsaved changes present:** warning state — explain that the current design has unsaved edits, then require an explicit choice before `Generate export` is enabled:
     - **`Save first, then export`** (recommended; primary option): clicking `Generate export` first performs a manual Save; only if the save succeeds is the export generated from that newly saved version. If save fails, the export is not generated and the save error is shown in the modal. The project becomes clean only when the save succeeds. Metadata records `source_type = saved` and the exact saved `design_configuration_id`/`design_version` used.
     - **`Export current unsaved edits`**: generates from the live editor state without saving the project. The editor generates an opaque `unsaved_state_id` (UUID) for the in-memory state being exported; metadata records `source_type = unsaved` with that identifier and no saved design configuration. After export, the project remains **`Unsaved changes`** and the success state says so explicitly. `unsaved_state_id` is correlation metadata only — it does not persist the design state, does not create a draft and does not enable restoration.
   - A compact source chip (`Saved version` / `Current unsaved edits` / `Unsaved changes`) stays beside the modal heading.
3. **Export type cards (single-select radio group):**

| Type | What is produced | UI notes |
| --- | --- | --- |
| **Panel PNG** | Transparent PNG of the selected panel at the manifest-defined print dimensions | Panel selector populated from `manifest.panels[]` (Front, Back, additional panels when available); defaults to the active panel; shows read-only dimensions/resolution from manifest/finalised Phase 4 budget; notes if a panel has no artwork (“This panel is empty — the PNG will be transparent”) without blocking export |
| **3D snapshot PNG** | PNG of the current 3D view | Disabled with explanation when 3D failed/is unavailable, or when the 3D view is still loading; captures the current camera view without app chrome |
| **Spec PDF** | Summary sheet: project name, garment model + version, colour/material selections, panels, notes and thumbnail where available | Reads the project notes from the editor's Design panel; shows a read-only note “Included from the Design panel”; no editing of project state inside the export modal |

4. **Filename field (editable):**
   - Default convention: **`{project-slug}-{export-type}-{panel-if-applicable}.{ext}`**
     - `export-type`: `panel` | `snapshot` | `spec`
     - `panel-if-applicable`: panel key, only for Panel PNG (e.g., `front`, `back`)
     - `ext`: `png` (panel, snapshot) or `pdf` (spec)
     - `project-slug`: project name lowercased to hyphen-separated characters; fallback `untitled-project`
   - Examples: `my-summer-tee-panel-front.png`, `my-summer-tee-snapshot.png`, `my-summer-tee-spec.pdf`, `untitled-project-spec.pdf`.
   - Pre-filled; updates automatically with type/panel **only until the user edits it**; `Reset to default` restores the generated name. The extension is fixed and appended automatically.
   - Editable base name is validated: required, no path separators or control characters, allowed letters/numbers/spaces/hyphens/underscores, maximum 120 characters including extension; server re-sanitises and stores a separate safe storage key. Inline validation message.
5. **Honest labelling:** persistent small text: “Exports are design files and previews, not production-certified manufacturing outputs.”
6. **Footer actions:** `Cancel` and primary `Generate export` (disabled until required choices — unsaved-state source and valid filename/type — are made).

**Export metadata (authoritative source record)**

- Every metadata registration includes `source_type`:
  - `saved`: `design_configuration_id` and `design_version` of the exact saved version used; server verifies the configuration belongs to the project.
  - `unsaved`: `unsaved_state_id` (UUID generated by the editor for the in-memory source state); `design_configuration_id` and `design_version` are null. Unsaved exports never create or update a `design_configurations` row.
- Fields and constraints are defined in PRD Section 9.2 (`exports`); the record supports audit and the dashboard source label without turning unsaved state into a draft. See Section 16.9.10 for the flow.

**Generation states**

- Generating: modal controls disabled; step progress `Generating file` → `Uploading` → `Saving to project`.
- Success: `Export ready`, filename, primary `Download` (fresh short-lived signed URL) and `Done`. Export record appears in the dashboard drawer list with its source label. For an unsaved-state export, the editor remains dirty and the modal explicitly states the project is still unsaved.
- Failure at generation, upload or metadata recording: inline alert naming the failed step, `Try again` and `Cancel`; never shows “ready”. If 3D snapshot generation fails mid-flow, the user can retry or choose Panel PNG/Spec PDF.
- Closing while generating is blocked (or requires explicit cancel confirmation); closing after success returns to the editor without changing save state.

**Downloads from dashboard export history**

- Each row's `Download` requests a fresh short-lived signed URL and downloads the file; per-row spinner; expired/failed links show an inline/toast error with retry. Export objects are never public URLs; files are design previews, not production-certified outputs.

**Scope:** **MVP** — Panel PNG, 3D snapshot PNG, Spec PDF, editable filenames, saved/unsaved source distinction with source metadata, private upload, metadata record and signed downloads. GLB export with baked design is Post-MVP (Phase 9 candidate, if validated); CMYK/tech-pack/production export controls and server-side export generation are Future and do not appear.

#### 16.5.9 User settings and theme preferences — `/settings`

**Layout:** Signed-in app shell; PageHeader `Settings`; desktop two-pane layout with sub-navigation tabs on the left (`Profile`, `Security`, `Appearance`) and content panel; mobile uses a horizontal tab bar or stacked sections. Content max-width ≈ 720 px.

| Tab | Content | States |
| --- | --- | --- |
| **Profile** | Display name (editable, required, trimmed, max 80); Email shown **read-only** with helper “Email can't be changed in the MVP”; primary `Save changes` (disabled until changed); compact `Sign out` action at the bottom | Saving spinner; inline field error; success toast/banner; save failure keeps inputs and shows error; no email-edit control |
| **Security** | Change password: Current password, New password (rules hint, show/hide), Confirm new password; primary `Update password` | Client validation, pending button, generic auth error, rate-limit message; success clears fields and shows confirmation; no 2FA/email verification UI in MVP. If the server commits the password change but the new session cookie is not established, force re-login with the new password and never auto-retry an indeterminate request (P3; Section 8.7) |
| **Appearance** | Theme preference: two selectable preview cards — **Light** and **Dark** (the only MVP options). Selection applies immediately across the whole app and persists: signed-in users sync to their account with device fallback (Q1); guests/signed-out users persist on the device. Helper: “Applies on every page.” No `System` option or disabled placeholder | Instant apply; account-sync or storage failure applies locally and shows a non-blocking error; no reload required |

**Password-change outcome (P3):** a successful change rotates the current session and revokes other sessions, so the user stays signed in only when the new session cookie is established. If the commit succeeds but the new cookie is not delivered, or the request outcome is indeterminate, the app forces re-login with the new password rather than retrying automatically.

**Scope:** MVP. Account-synced theme preference depends on `users.theme_preference` (PRD Section 9.2) and `PATCH /api/v1/me/preferences` (PRD Section 8.3).

#### 16.5.10 Supporting pages and global patterns

- **404:** clear “Page not found” with `Back to dashboard` (signed in) or `Go to homepage` (public).
- **Access denied / missing owned resource:** same not-found presentation; never confirms another user's resource exists.
- **Route error boundary:** friendly message, `Try again`, and safe navigation link; no stack traces.
- **Auth-guard redirects:** signed-out access to `/dashboard`, `/settings` or `/editor/[projectId]` redirects to `/login?next=…`; signed-in access to guest-only auth pages redirects to `/dashboard`.
- Cross-cutting loading, empty, error, success and session-expiry patterns are consolidated in Sections 16.9.12 and 16.10.3.

### 16.6 Editor Workspace Layout

#### 16.6.1 Reference desktop layout (≥ 1440 px)

```
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│ Top toolbar (56 px)                                                                          │
│ [← Dashboard] [Project name ✎]        [Undo] [Redo]      [Unsaved changes] [Save] [Export] [⋯] │
├───────────────────────┬───────────────────────────────────────────────────┬─────────────────┤
│ LEFT PANEL (304 px)   │ Workspace toolbar                                 │ RIGHT PANEL     │
│ [Tools] [Layers]      │ [Panel: Front | Back]        [Split | 2D | 3D]     │ (320 px)        │
│                       ├────────────────────────┬──────────────────────────┤ [Design]        │
│ Tools or layer list   │ 2D CANVAS              │ 3D VIEWPORT              │ [Properties]    │
│ (internally scrolls)  │ checkerboard,          │ neutral studio backdrop, │ inspector       │
│                       │ print-area boundary,   │ garment preview,         │ (internally     │
│                       │ safe-margin guide,     │ views / zoom overlay     │ scrolls)        │
│                       │ zoom controls          │                          │                 │
├───────────────────────┴────────────────────────┴──────────────────────────┴─────────────────┤
│ Status bar (28 px): Crew-Neck Tee · v1 · Panel Front · 2048×2048 px · Zoom 100% · ? Shortcuts │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

- At ≥ 1440 px both side panels are docked and expanded by default; each can collapse to a 48 px icon rail.
- Below 1440 px, side panels collapse by default to icon rails and open as overlay drawers so the 50/50 Split workspace keeps usable width (Section 16.10.2). The diagram is not a minimum-width claim.
- No minimum workspace or pane pixel width is specified; panes are flexible, never clipped and never horizontally scrolled at page level.
- Docked panel widths are 304 px (left) and 320 px (right) when expanded at ≥ 1440 px. Panel contents scroll internally while the workspace toolbar, top toolbar and status bar stay fixed.

#### 16.6.2 Top toolbar

| Group | Controls |
| --- | --- |
| Left | `← Dashboard` button (unsaved-changes guard applied); editable project name — click/press Enter to edit inline, Enter/blur commits, Esc cancels; commits a name-only `PATCH` immediately, reverting with an inline error if it fails (does not change design dirty state) |
| Centre-left | Undo and Redo icon buttons with tooltips and shortcuts; disabled when no history |
| Right | Save status text (`Saved` / `Unsaved changes` / `Saving…` / `Save failed`); `Save` button (disabled when clean or saving; spinner while saving); `Export` button; overflow/account menu (`Theme: Light / Dark`, `Dashboard`, `Settings`, `Log out`) |

- Never displays an autosave toggle or “autosaved” wording.
- Theme control is in the overflow menu rather than duplicated in the toolbar; Settings → Appearance remains the full preference screen.
- Desktop toolbar controls are keyboard reachable. On mobile the toolbar reduces to Back, project name, Save only when unsaved changes exist, Export and the theme/account menu (Section 16.10.2).

#### 16.6.3 Left panel — Tools and Layers

**Tools tab**

- Tool buttons with icon, label, shortcut and tooltip: `Select (V)`, `Image (I)`, `Text (T)`, `Shape (R)` (rectangle/ellipse).
- Active tool uses accent tint, border and weight; disabled while 3D/asset loading only where the action depends on that load.
- `Image` opens the Asset picker dialog (Section 16.9.6). `Text` adds a text layer and enters in-place editing. `Shape` adds a simple rectangle/ellipse layer.
- One-line contextual hint for the active tool (e.g., “Drag to move. Use handles or Properties to resize.”).
- Canvas zoom/fit controls live on the 2D canvas pane, not in Tools.

**Layers tab**

- Panel-scoped list, topmost layer first; switching the active panel switches both canvas and layer list.
- Row: drag handle, type icon/thumbnail, layer name (auto-generated; **rename is Post-MVP**), visibility toggle, lock toggle and row overflow menu.
- Row menu: `Move up`, `Move down`, `Duplicate`, `Delete` — duplicate is **MVP** per PRD 5.6.
- Supported operations: select, reorder (drag-and-drop and keyboard-accessible menu), show/hide, lock, duplicate, delete.
- Selection is synchronised in both directions with the canvas; selecting on canvas scrolls the row into view and vice versa.
- Hidden rows are visibly dimmed with icon/text cues; locked rows show a lock icon and disable canvas transforms (still selectable to unlock).
- Empty state: “No layers yet. Add an image or text to start.”
- Touch/mobile editing panels are not exposed on mobile (view-first); tablet uses slide-over drawers (Section 16.10.2).

#### 16.6.4 Central workspace — 2D canvas and 3D viewport

**Workspace toolbar**

- **Panel tabs** generated from `manifest.panels[]` (`Front`, `Back`, plus any additional manifest panels). Active tab highlighted with indicator + weight; switching panels changes the canvas and layer list, and may move the 3D camera to the matching view without unexpectedly resetting user rotation (PRD 5.7).
- **Layout control:** segmented `Split | 2D | 3D`; default **Split 50/50**. Split remains available on desktop; single-pane options expand the visible pane. Split ratio is draggable via a divider (pointer and keyboard arrow keys; double-click/double-press resets to 50/50) and remembered while toggling within the session. On tablet 768–1023 px the split option is not offered and a `2D | 3D` toggle selects the single visible pane (Section 16.10.2).

**2D canvas pane**

- Renders the active panel at its manifest coordinate space: transparent print area over a theme-aware checkerboard (not exported), visible print-area boundary and optional safe-margin guide (not exported), optional garment-outline guide (not exported).
- Displays all layers, selection outline, corner/edge resize handles and rotation handle. Numeric alternatives for every transform live in Properties.
- Visual warning when an element extends beyond the print area or crosses a seam boundary; snapping/alignment guides are **Post-MVP** and not shown.
- Current tool action shown by pointer cursor; text editing works in place; aspect-ratio lock toggle for images.
- Canvas zoom/fit controls (`−`, `%`, `+`, `Fit`) overlay the pane; zoom applies to the 2D view, not artwork coordinates. Canvas re-fits on resize while preserving artwork coordinates (PRD 5.1).
- Empty-panel guidance overlay: “Add an image or text to start designing.” disappears once a layer exists.
- No server request per edit; all changes go through `editor-core` state.

**3D viewport pane**

- Full-pane R3F WebGL viewport with neutral studio backdrop; the garment is the visual focus. Backdrop/checkerboard/guide colours are UI chrome only and never affect scene lighting or material appearance (Section 16.7.1).
- View controls overlay (top-right): manifest-driven preset views (`Front`, `Back`, `Left`, `Right` for the MVP T-shirt) plus `Reset`; zoom `+`, `−`, `Fit` beneath. All are real buttons with accessible labels so keyboard/screen-reader users can use views without pointer gestures.
- Pointer: drag to orbit, scroll to zoom (bounded so the camera cannot enter the garment or zoom indefinitely); pan optional/limited. Touch: one-finger rotate, pinch zoom; two-finger pan optional. When the viewport has focus, arrow keys rotate in small increments; `Reset`/`Home` returns to the default view. Damping optional; turntable auto-rotation is Post-MVP and not shown.
- Loading overlay: editor shell remains usable where possible; viewport shows labelled progress (“Loading 3D model… {N}%”); controls disabled until ready.
- Error state: non-blocking card inside the viewport — “3D preview couldn't load.” with `Retry` and `Continue in 2D`. WebGL-unavailable message similarly keeps 2D usable. 3D snapshot export is disabled while unavailable; thumbnail falls back to panel preview on save.
- Subtle “Updating preview…” indicator appears only while a 2D→3D texture update is pending (debounced), not on every frame. Material/colour changes update immediately.
- No floating debug/camera sliders or experimental controls; a small disclaimer is available in the Shortcuts/Help popover and in the export modal.

#### 16.6.5 Right panel — Design and Properties

**Design tab (garment)**

- **Garment colour:** one control group per editable material slot from `manifest.materialSlots[]` (e.g., body/trim if declared). Each has current colour swatch, curated palette swatches, validated hex input (`#RRGGBB`), and reset-to-default. Changes update the 3D preview immediately and mark the project dirty.
- **Fabric / material:** preset list/cards from manifest data (2–3 T-shirt presets at MVP), each with name and small swatch/preview; selected state visible; applying updates 3D immediately.
- **Project notes:** optional textarea at the bottom (collapsible `InspectorSection`) stored in `design_state.notes`, saved with the project and included in the Spec PDF. Editing notes marks the project dirty. This is the single editing location for project notes.

**Properties tab (selected layer)**

- Empty state when nothing is selected: “Select a layer on the canvas or in the Layers list to edit its properties.”
- Common: layer type/name read-only (rename Post-MVP); position X/Y, width/height, rotation and opacity as numeric inputs with units, plus optional opacity slider paired with the numeric field; lock and hide quick toggles. All numeric values are validated and commit on Enter/blur, with undo grouping.
- **Text layer:** text content textarea (also edited in place), font family selector from the curated bundled canvas font list, font size, colour, bold/italic toggles, alignment (left/centre/right) and line-height basics. Letter spacing and text stroke are excluded from baseline MVP; both are optional **MVP-stretch** items subject to implementation feasibility and are not shown in baseline controls (PRD 12.2; Section 16.11.2).
- **Image layer:** `Replace image` (opens Asset picker), aspect-ratio lock toggle, reset transform.
- **Shape layer:** fill colour (`ColorField`), opacity; simple rectangle/ellipse only.
- Selecting a layer makes the Properties tab available; on selection from the canvas, Properties becomes the active tab without losing Design access via the tab.

#### 16.6.6 Status bar

- Left-to-right: garment model name + pinned version; active panel label and manifest dimensions; canvas zoom percentage; save status; `? Shortcuts` button/tooltip.
- Displays current state text, not only colour (e.g., “Unsaved changes”, “Saving…”, “Saved”).

#### 16.6.7 Editor overlays

| Overlay | Trigger | Content / actions |
| --- | --- | --- |
| **Export modal** | Toolbar `Export` | Section 16.5.8; cancelled/closed returns focus to Export button |
| **Unsaved-changes dialog** | Back, account-menu navigation, leaving editor via in-app link while dirty | Title “Save changes before leaving?”; **`Stay`** (default focus), **`Save & leave`** (manual Save; navigates only after success; failure keeps dialog with error), **`Leave without saving`** (danger; discards in-memory changes). Browser refresh/close uses native `beforeunload` prompt |
| **Asset picker** | Image tool, `Replace image` | Section 16.9.6; tabs Upload / Your uploads; cancelled/closed leaves canvas unchanged |
| **Session-expired dialog** | Any editor API call returns session-expired 401 | Section 16.9.12; editor state preserved in memory; no navigation that unloads the tab |
| **Shortcuts help** | Status bar `?` or overflow menu | Shortcut list from a single constants source, including V/I/T/R, Undo/Redo, Ctrl/Cmd+S, Delete, Esc; also states 3D previews/exports are design previews, not production-certified |
| **Error boundary / recovery** | Editor crash | `Try again`, `Reload project from last saved state` (warns unsaved changes will be lost), `Back to dashboard` |

Overlays trap focus, close on Esc where non-destructive, and return focus to their trigger.

#### 16.6.8 Responsive editor behaviour

The authoritative breakpoint table is **Section 16.10.2**. Editor summary:

- **≥ 1440 px:** Split 50/50 default; both side panels docked and expanded by default, collapsible to 48 px rails.
- **1024–1439 px:** Split 50/50 default; side panels collapsed by default to rails and open as overlay drawers; `Split | 2D | 3D` available; adaptive single-pane fallback if measured workspace cannot present Split with usable controls.
- **768–1023 px:** single-pane only; `2D | 3D` toggle; Tools/Layers and Design/Properties in slide-over drawers; no Split option.
- **< 768 px:** view-first mobile editor; 3D preview + read-only 2D panel preview, touch rotate/zoom and view controls; no layer editing, tool drawers or transform handles; Back, project name, Save only when unsaved changes exist, Export and theme/account menu; notice that full editing is available on a larger screen.

- Editor is height-constrained (`100dvh`/dynamic viewport) with internal pane scrolling only; no horizontal page scroll at any width.
- Touch controls on tablet/mobile use at least 44×44 px effective hit areas; hints adapt so hover-only instructions are not required.
- Full feature parity on phones is **not** an MVP requirement (PRD 13.4).

#### 16.6.9 Keyboard and focus rules

- Every editor action has a keyboard path: tools, undo/redo, Save, Export, layer selection/reorder/hide/lock/duplicate/delete, numeric properties, colour/fabric controls, panel/view/zoom buttons and modal actions.
- Canvas interactions have alternatives: numeric transform/opacity fields, layer Move up/down, view/zoom buttons and keyboard orbit.
- Visible 2 px focus ring with offset; no focus trap in non-modal panels; focus returns after dialogs close.

### 16.7 Light and Dark Theme System

#### 16.7.1 Theming model

- **MVP modes:** **Light** and **Dark** only. **Default:** Light when no preference is stored. **Switching:** manual only. **System-following** (follow OS preference) is a **Future** enhancement, not shown as a disabled control in MVP.
- Themes are semantic token sets defined once as CSS custom properties and applied through `data-theme="light" | "dark"` on the document root. Components consume tokens only — no hard-coded colours and no page-level theme overrides.
- `color-scheme` matches the active theme so native controls and scrollbars render appropriately.
- ThemeToggle appears in the public header, auth minimal header, signed-in app top bar and Settings → Appearance; the editor exposes Light/Dark in its overflow/account menu.
- Switching applies instantly across the current page, re-themes all shared components and open overlays, and updates other open tabs in the same browser so the application remains consistent.
- **Persistence and precedence (founder decision Q1):**
  1. **Signed-in user with `theme_preference` set:** account preference wins on load and across devices.
  2. **Signed-in user with `theme_preference = null`, or guest/signed-out:** device-persisted preference applies (browser storage or cookie).
  3. **No stored preference:** Light.
  - A pre-paint bootstrap reads the device preference to avoid a theme flash; after sign-in/profile load, the account preference becomes authoritative. Choosing Light or Dark applies immediately, updates device persistence and, when signed in, syncs to the account through `PATCH /api/v1/me/preferences`. If account sync or local storage fails, the theme stays applied locally and a non-blocking error is shown.
- **Invariants:** changing theme **never** changes garment colour values, material presets, artwork pixels, 2D canvas content, exported PNG/PDF pixels, 3D scene lighting, environment/HDR, tone mapping, shadows or material rendering. Theme tokens cover app chrome, controls, checkerboard/guides/selection overlays and the neutral viewport surround only; they do not drive 3D lights or material parameters. A 3D snapshot exports the same scene regardless of UI theme.

#### 16.7.2 Colour tokens — Light and Dark (temporary “Atelier Ink” branding)

All values below are proposed starting tokens, **subject to Phase 3 contrast verification** against WCAG 2.2 AA. Semantic token names; sRGB hex. If a pair fails, adjust the nearest shade and record verified values before implementation sign-off.

| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| `--bg-canvas` | `#F5F4F0` | `#0F1113` | Page background |
| `--bg-surface` | `#FFFFFF` | `#171A1E` | Cards, panels, modals |
| `--bg-subtle` | `#EEECE6` | `#1E2227` | Secondary panels, headers, hover surfaces |
| `--bg-muted` | `#E5E2DA` | `#252A31` | Inputs, tracks, inactive tabs |
| `--bg-inverse` | `#1B1D21` | `#F2F3F5` | Tooltips, inverse pills |
| `--text-primary` | `#1A1C1F` | `#F1F2F4` | Headings, primary text |
| `--text-secondary` | `#4D525A` | `#B7BDC7` | Body secondary, descriptions |
| `--text-tertiary` | `#6B717C` | `#8E96A3` | Hints, metadata (contrast-checked) |
| `--text-inverse` | `#FFFFFF` | `#111315` | Text on inverse surfaces |
| `--border-subtle` | `#E2DFD8` | `#262B32` | Dividers, card borders |
| `--border-strong` | `#C8C4BA` | `#3B424C` | Input boundaries |
| `--accent` | `#2452D6` | `#5B7CF7` | Primary actions, links, active indicators |
| `--accent-hover` | `#1D41AE` | `#7A95FA` | Hover |
| `--accent-active` | `#17358F` | `#93A9FB` | Pressed |
| `--accent-foreground` | `#FFFFFF` | `#0B1020` | Text/icons on accent fill |
| `--accent-subtle` | `#E9EEFD` | `#1B2540` | Selected backgrounds |
| `--accent-border` | `#B7C6F5` | `#3A4F8F` | Selected outlines |
| `--focus-ring` | `#2452D6` | `#8FA8FF` | 2 px focus ring, 2 px offset |
| `--success` / `--success-subtle` | `#16734B` / `#E6F4EE` | `#4EC38C` / `#12291F` | Saved confirmation, success alerts |
| `--warning` / `--warning-subtle` | `#9A5B00` / `#FBF0DC` | `#E7A545` / `#2D2313` | Unsaved warning, caution alerts |
| `--danger` / `--danger-subtle` | `#B8322C` / `#FBEAE8` | `#F07870` / `#311A19` | Destructive actions, errors |
| `--info` / `--info-subtle` | `#1F5FA8` / `#E8F1FB` | `#6FB1F0` / `#132538` | Informational banners |
| `--overlay` | `rgba(15,17,19,0.48)` | `rgba(0,0,0,0.62)` | Modal backdrops |
| `--shadow-color` | `rgba(20,22,26,0.10)` | `rgba(0,0,0,0.45)` | Elevation shadow base |
| `--viewport-bg` | `#E9E7E1` | `#0B0C0E` | 3D viewport surround (not scene lighting) |
| `--canvas-checker-a` | `#F3F2EE` | `#2A2E34` | Transparency checkerboard square A |
| `--canvas-checker-b` | `#E7E5DF` | `#22262B` | Transparency checkerboard square B |
| `--canvas-guide` | `#6B717C` | `#7D8592` | Print-area boundary and guide lines |
| `--selection` | `#2452D6` | `#7A95FA` | Canvas selection outline/handles |

- Editor surfaces map to these tokens: toolbars/panels `--bg-surface`, canvas/workspace gutter `--bg-canvas`/`--bg-subtle`, status bar `--bg-subtle`, overlays `--overlay`. Do not create a separate competing token set for the editor.
- **Verification requirement:** normal text pairs ≥ 4.5:1; large text and UI boundaries/icons/focus indicators ≥ 3:1. Test every semantic foreground/background pairing used by components in both themes before Phase 3 implementation sign-off.

#### 16.7.3 Typography

| Role | Family | Weight / size / line-height | Usage |
| --- | --- | --- | --- |
| Editorial display | **Instrument Serif** | 400; `display-xl` 56/60 desktop (40/46 mobile), `display-l` 44/50 (34/40 mobile) | Landing hero and landing section accents **only** |
| UI & body | **Geist Sans** | 400 body, 500 labels/buttons, 600 headings; scale below | Entire app UI, landing body, editor chrome, forms, auth |
| Technical / mono | **JetBrains Mono** | 400/500; 12–13/18 | Dimensions, hex values, model versions, coordinates, shortcut keycaps |

UI scale: `h1` 32/40 (mobile 28/36), `h2` 24/32, `h3` 20/28, `h4` 16/24 (600); `body-l` 16/26, `body` 14/22, `body-s` 13/20 (400); `label` 13/18 (500); `caption` 12/16 (400/500). Tabular numerals for numeric fields and property panels.

- Fonts are self-hosted/bundled with the app (no external runtime font downloads); use system fallback stacks while loading. Licences are verified in Phase 3.
- Instrument Serif never appears in editor chrome, dashboard controls, buttons, forms or auth screens.
- The 2D text tool offers a curated, licence-safe **bundled canvas font list** defined in shared constants; it is separate from the UI typefaces and must remain available for offline/browser export.

#### 16.7.4 Spacing, radii, elevation, motion, icons and layering

| Token group | Values |
| --- | --- |
| Spacing | 4 px base: 0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 72, 80, 96. SaaS surfaces use standard spacing; editor panels use compact steps down to 4/8 px |
| Radii | `sm 4`, `md 6`, `lg 8`, `xl 12`, `full 9999`. Buttons/inputs `md`; cards/modals `lg`/`xl`; editor panels `md`/`sm`; no oversized pill-shaped content cards |
| Borders | 1 px subtle default; 1 px strong inputs; selected/active state uses 2 px accent border/indicator plus weight/icon cue |
| Shadows | `xs` cards, `md` dropdowns/popovers, `lg` modals, built from `--shadow-color`; dark theme leans on borders over heavy shadow |
| Motion | 120 ms micro-feedback, 180 ms popover/dialog, 240 ms drawer; ease `cubic-bezier(0.2, 0, 0, 1)`. No decorative/looping animation; `prefers-reduced-motion` removes non-essential transitions |
| Icons | **Lucide** outline set (ISC licence verified in Phase 3); 16/20 px in chrome, 24 px in empty/large states; 1.5–1.75 px stroke; icons always paired with visible text or tooltip + accessible name |
| Layering | Base 0 → sticky header 100 → dropdown 200 → drawer 300 → modal 400 → toast 500 → tooltip 600 |
| Targets | Pointer targets ≥ 24×24 CSS px (WCAG 2.2 AA); touch/mobile controls provide effective hit areas ≥ 44×44 px; dense desktop editor controls ≥ 32×32 px with adequate spacing. Visual dimensions may be smaller than the effective hit area (Section 16.10.1) |

### 16.8 Component Inventory

**Scope rule:** only **Section 16.8.1** is required for MVP. Section 16.8.2 lists reusable/supporting primitives that may be satisfied by composition or internal primitives and are **not** standalone MVP deliverables. Section 16.8.3 lists non-MVP components (MVP-stretch, Post-MVP, Future and deferred) that must **not** be built for baseline MVP.

#### 16.8.1 MVP-required reusable components

These must exist in an accessible form by the time the referenced MVP screens ship, either as shared primitives or composed patterns.

| Component | Variants / sizes | States | Primary use |
| --- | --- | --- | --- |
| **Button** | `primary`, `secondary`, `ghost`, `danger`, `link`; visual heights `sm` 32 px, `md` 40 px, `lg` 48 px (touch/mobile effective hit area must meet Section 16.7.4); optional leading/trailing icon; full-width | Default, hover, active, focus-visible, disabled, loading (spinner + preserved width) | All actions across public, auth, dashboard, settings and editor |
| **IconButton** | `ghost` / `subtle`; 32–40 px visual size with effective touch/mobile hit area ≥ 44×44 px and adequate spacing | Default, hover, active, focus-visible, disabled, pressed/selected, loading | Toolbar, panels, layer controls, view/zoom controls, compact actions |
| **ThemeToggle** | Icon-only (sun/moon); accessible label describes action/current theme; tooltip | Light, Dark, focus-visible | Public header, auth header, app top bar, editor overflow menu |
| **DropdownMenu** | Items, icon items, separators, shortcut hints, danger items; aligned to trigger | Closed, open, hovered, focus-visible, disabled item | Avatar menu, editor overflow menu, card/layer overflow menus |
| **Tooltip** | Hover/focus label; short delay (~300 ms); never contains essential-only information | Visible, hidden, focus-visible | Shortcuts, icon meanings, disabled-reason explanations |
| **Card** | Bordered surface; project/category/model/export/theme option contexts | Default, hover (where clickable), selected, focus-within, loading skeleton | Landing highlights, catalogue, dashboard, export/theme option cards |
| **Badge / StatusPill** | Neutral, accent, success, warning, danger; optional dot/icon | Static; never the only status cue | Model version, save status, export type, source-state chip (`Saved version`, `Current unsaved edits`) |
| **Avatar / UserMenu** | Initials avatar (image optional, not required); dropdown trigger with account links | Closed, open, focus-visible, signed-in only | Top bar, public header signed-in state, mobile navigation |
| **Breadcrumbs** | Chevron-separated links; collapses to back control on mobile | Default, current page, focus-visible | Catalogue → category/model selection; hierarchical pages |
| **PageHeader** | Title, optional description, action slot, optional back link | Static | Catalogue, dashboard, settings, error pages |
| **AppSidebarNav** | Vertical links with icon + label; active indicator unaffected by colour alone | Active, inactive, hover, focus-visible, drawer mode | Signed-in shell (`/dashboard`, `/settings`) |
| **Tabs** | Underline tabs (settings) and compact panel tabs (editor); keyboard arrow navigation | Selected, hover, focus-visible, disabled | Settings sub-navigation; editor `Tools/Layers`, `Design/Properties` |
| **SegmentedControl** | 2–4 mutually exclusive options; icon or label; selected state has border + fill + indicator | Selected, unselected, hover, focus-visible, disabled | Editor `Split / 2D / 3D`; tablet/mobile `2D / 3D` |
| **TextField** | `sm`/`md`; optional prefix/suffix icon (e.g., password show/hide); helper text, error text, counter | Default, focus, filled, read-only, disabled, error, success | Auth forms, settings, rename dialog, filename and hex fields |
| **TextArea** | `sm`/`md`; optional auto-grow; helper/error/counter | Default, focus, disabled, error | Project notes, text-layer content |
| **Select** | Accessible listbox/select; `sm`/`md`; placeholder, error | Default, open, selected, focus-visible, disabled, error | Text-layer font family and other enumerated options not using `SegmentedControl` |
| **Checkbox / Radio / Switch** | Label + optional description + optional error | Checked/on, unchecked/off, indeterminate (checkbox), focus-visible, disabled, error | Aspect-ratio lock, boolean inspector options |
| **RadioCard** | Large selectable card with radio indicator, title, description; group semantics | Selected, unselected, hover, focus-visible, disabled | Export type/source choice, Light/Dark theme previews |
| **NumberInput** | Numeric input with optional step buttons, unit suffix (`px`, `%`, `°`), min/max/step; paired with label | Default, focus, invalid, disabled, at-limit | Position X/Y, width/height, rotation, opacity, font size |
| **ColorField** | Swatch trigger + hex text input (`#RRGGBB`) + reset-to-default where relevant | Default, open, focus-visible, invalid hex, disabled, changed | Garment slot colour, text fill, shape fill |
| **Swatch** | 24–32 px colour chip; optional selected checkmark/ring; accessible name/tooltip with colour name | Default, hover, selected, focus-visible, disabled | Curated palettes, material swatches, colour fields |
| **Dialog / Modal** | Sizes `sm` (confirm), `md` (form/export), `lg` (asset picker/export); header/body/footer slots; scroll lock; focus trap | Opening, open, busy/loading, closing; close blocked while destructive action/generation is in progress | Export, rename, unsaved changes, session expiry, shortcuts help |
| **ConfirmDialog** | Built from `Dialog`; message naming the item; safe default focus (`Cancel`) | Confirming, pending, error | Delete project |
| **Drawer / Sheet** | Right/left side panel; bottom-sheet variant on mobile; backdrop; focus trap | Opening, open, busy, closing | Mobile navigation, dashboard Details & exports, tablet editor panels |
| **Alert / InlineBanner** | `info`, `success`, `warning`, `danger`; optional icon, action slot, dismiss button; appropriate live-region role | Static, dismissible, with action | Form-level errors, 3D unavailable, unsaved export warning, page/section errors |
| **Toast** | `success`, `error`, `info`; optional action; stacked bottom-right desktop / bottom mobile | Entering, visible, auto-dismiss (success ~4 s), persistent error, action-triggered dismiss | Save, duplicate, delete, download confirmations and transient failures |
| **Kbd / ShortcutHint** | Keycap chip(s); inline or grouped in shortcut lists | Static | Toolbar tooltips, shortcuts help, status bar help trigger |
| **EmptyState** | Icon, title, one-sentence explanation, primary/secondary action | Static | Empty dashboard, catalogue/models, layers, exports, Properties with no selection |
| **Skeleton** | Text line, card, thumbnail, list row; reduced-motion-safe static/shimmer | Loading | Dashboard, catalogue, model selection, settings, details drawer |
| **Spinner / ProgressBar** | Inline spinner; determinate progress with label/percentage; indeterminate bar | Loading, complete (brief), error handled by surrounding alert | Buttons, 3D model loading, upload progress, export steps |
| **FileDropzone / UploadItem** | Dropzone + file input fallback; item with thumbnail/name/percentage; lists accepted types/limits | Idle, drag-over, file-selected, validating, uploading %, processing, success, error with reason + retry, cancelled | Asset picker Upload tab |
| **Thumbnail** | **4:3** ratio by default; cover/contain variant; fallback illustration/icon; optional status overlay | Loading, loaded, error → placeholder, missing → placeholder | Project cards, 3D snapshot/panel thumbnails, category/model cards, asset previews |
| **DataList / ExportRow** | Responsive list row; columns collapse to stacked metadata on mobile; includes source label | Default, hover, downloading/loading, error, empty | Export history in Details & exports drawer |
| **ToolButton** | Icon + label in expanded tools panel; icon-only in compact rail; shortcut hint | Default, hover, active tool, focus-visible, disabled | `Select`, `Image`, `Text`, `Shape` |
| **LayerRow** | Drag handle, type icon/thumbnail, name, visibility, lock, overflow menu (`Move up`, `Move down`, `Duplicate`, `Delete`); keyboard-operable | Default, selected, hidden, locked, dragging, focus-visible | Editor Layers tab (rename is Post-MVP) |
| **PanelTabs** | Tabs generated from `manifest.panels[]` (e.g., Front, Back) | Active, inactive, hover, focus-visible, disabled while loading | Editor workspace toolbar |
| **ViewControlGroup** | Preset-view buttons from `manifest.views[]` + Reset; zoom `+`, `−`, Fit; icon + accessible label + tooltip | Active view, hover, focus-visible, disabled while loading/unavailable | 3D viewport overlay; keyboard/screen-reader alternative to orbit/zoom gestures |
| **Splitter** | Vertical draggable divider; focused state; keyboard arrow resizing; double-click/double-press resets to 50/50 | Default, hover, dragging, focus-visible | Between 2D canvas and 3D viewport in Split mode |
| **InspectorSection** | Collapsible labelled group with optional reset/action link | Expanded, collapsed, disabled | Design tab (Garment, Fabric, Project notes) |

#### 16.8.2 Reusable / supporting primitives — not standalone MVP commitments

These may be implemented internally, composed from accessible library primitives, or added when first needed. None is a separate MVP sign-off item and none justifies adding UI scope.

| Primitive / helper | Status | Rule |
| --- | --- | --- |
| **Popover** | Supporting | May be internal to `ColorField` or menus; not a separate deliverable |
| **Slider** | Optional convenience | Numeric input is the required transform/opacity control; add a paired slider only where it does not replace the numeric field |
| **Avatar image** | Optional | Initials avatar satisfies MVP; no avatar upload flow is required |
| **Progress ring / detailed shimmer variants** | Optional | Spinner/ProgressBar and Skeleton satisfy MVP; choose whichever is clearest |
| **Low-level focus-trap / portal / positioning helpers** | Implementation detail | Use existing accessible primitives; not separate UI components |
| **Generic test/demo gallery** | Not an MVP requirement | Visual/accessibility checks can be covered by tests or preview pages without shipping a component gallery |

#### 16.8.3 Non-MVP components (MVP-stretch, Post-MVP, Future and deferred) — do not build in baseline MVP

| Component / pattern | Scope | Trigger / note |
| --- | --- | --- |
| `SearchField`, `FilterBar`, `SortControl`, `TagInput` / `TagFilter`, `FolderTree`, `BulkActionBar`, `ListViewToggle` | Post-MVP | Only if dashboard search, filtering, sorting, tags, folders, bulk actions or list view are later approved |
| Inline layer rename editor | Post-MVP | Layer rename is Post-MVP (PRD 3.10) |
| `SnapGuideOverlay` / alignment-guide controls | Post-MVP | Snapping/alignment guides are Post-MVP (PRD 5.2) |
| `TurntableToggle` / auto-rotation control | Post-MVP polish | Auto-rotation is Post-MVP; default off if later added (PRD 6.4) |
| Advanced fabric controls | Post-MVP | Fabric tinting with patterns, texture scale, more fabrics, fabric-specific previews (PRD 3.7/6.8) |
| `LetterSpacingField`, `TextStrokeControl` | MVP-stretch (not baseline MVP) | Optional; subject to implementation feasibility. Add only if PRD 12.2 text letter spacing/stroke is promoted, using existing Properties patterns |
| SVG upload control | MVP-stretch (not baseline MVP) | Add only after robust SVG sanitisation and validation are implemented |
| `SystemThemeOption` / OS-follow control | Future | System-following theme is a Future enhancement; no MVP control or disabled placeholder |
| Email verification screens/banners | Deferred — no committed phase (Q3) | Not part of the Phase 2 specification, not MVP/MVP-stretch, and not a committed Future roadmap item |
| `SocialLoginButtons` | Post-MVP | OAuth/social login is Post-MVP (PRD 3.1) |
| Admin catalogue table / asset uploader | Post-MVP | Catalogue management is script-based in MVP (D14) |
| GLB export with baked design control | Post-MVP | PRD 3.14 / Phase 9 candidate subject to validation |
| Production export controls (CMYK, bleed, custom DPI, tech packs) | Future | Not production-certified and outside current roadmap |
| Template gallery (small) and saved design history/version controls | Post-MVP | Scheduled in Phase 9 if time allows (PRD roadmap and Section 16.11.3) |
| Outfit builder / combined outfit preview controls | Post-MVP | Scheduled in Phase 8 (PRD roadmap and Section 16.11.3) |
| Template marketplace, virtual try-on, comments/sharing, teams/organisations, collaboration presence, billing | Future | Only if later approved in the PRD |

**Component rules**

- **Layout primitives** (app shell, auth card layout, editor three-column shell, workspace toolbar, status bar) are composed templates using the components above, not separate visual systems.
- All interactive components meet the target sizes in Section 16.7.4; every focusable component shows the shared focus ring; disabled controls use native or `aria-disabled` semantics appropriately and do not rely on colour alone.
- Visual component dimensions are distinct from the effective interactive hit area: on touch/mobile, controls whose visual size is 40 px or smaller (e.g., Button `md`, IconButton, Swatch) must provide an effective hit area of at least 44×44 CSS px via layout size or a non-overlapping expanded hit area. Expanded hit areas never overlap adjacent interactive targets or obscure neighbouring content.
- Do not create page-specific variants of `Button`, `Dialog`, `TextField`, `Badge` or `Card`; add a strictly scoped variant only when it is reusable.
- Light and Dark parity — including hover, selected, disabled, error and placeholder states — is checked for every component.
- `RadioCard` is the single selectable-option-card pattern for export types/source and theme previews.

### 16.9 Interaction Flows

These flows describe user-visible behaviour and state handling. Where a screen layout is already specified, it is not repeated.

#### 16.9.1 Theme switching (decided — Q1)

1. User clicks the ThemeToggle in the public header, auth header, app top bar, or editor overflow menu, or chooses `Light` / `Dark` in Settings → Appearance.
2. The theme applies **immediately** to the current page and all shared components (`data-theme` changes; CSS variables update); no reload, no flash.
3. The control state and Settings selection update to match. Any other open tab in the same browser is updated to the same theme.
4. The preference is stored on the device immediately. If the user is signed in, the change also syncs to `users.theme_preference` through `PATCH /api/v1/me/preferences` (Zod-validated). On load, resolution order is account preference → device preference → Light (Section 16.7.1); pre-paint device application prevents a flash before profile data arrives.
5. If account sync or local storage fails, the theme still applies locally and a non-blocking error is shown; the local state is not rolled back.
6. Garment colours, material presets, artwork pixels, 2D canvas content, 3D lighting/environment/tone mapping/shadows/material rendering and export output do **not** change.

#### 16.9.2 Registration — `/register`

1. User opens `/register` from the public header, login page or landing CTA.
2. Client validates required fields, email format, password rules and password confirmation as the user leaves fields and again on submit.
3. On valid submit, the form posts to `POST /api/v1/auth/register` (Zod-validated on client and server). The button shows a spinner and is disabled; duplicate submits are blocked.
4. Server rate-limits, validates, normalises the email, hashes the password with the approved adaptive algorithm and creates the user only through the `server/auth` registration service (Prisma). No client code writes user records.
5. Success returns a generic response and creates no session. The user signs in through the approved custom login flow (`POST /api/v1/auth/login` with the entered credentials) when available, or is sent to `/login` with a success notice. Either route ends at `/dashboard` (or a validated same-origin `next` path).
6. Validation errors appear inline and in a form alert with focus moved appropriately. A duplicate email, weak password, rate limit or network failure shows a clear, safe message without revealing whether an email exists and without echoing the password.

#### 16.9.3 Login — `/login`

1. Signed-out user submits Email and Password through `POST /api/v1/auth/login` (approved custom database-backed sessions — P3).
2. Field validation runs first; valid submission disables the button and shows a spinner.
3. Success creates a new session storing only the SHA-256 token hash with a fixed seven-day absolute expiry, sets the `HttpOnly` session cookie and session-bound CSRF cookie, and navigates to a validated `next` path or `/dashboard`. Signed-in visitors to auth pages are redirected to `/dashboard`.
4. Invalid credentials show a generic “Email or password is incorrect.” message; rate limiting shows a short wait-and-retry message; network errors allow retry.
5. `Forgot password?` is visible only once the reset flow is implemented and enabled. No social buttons or “Remember me” control appear in MVP.
6. `next` values are restricted to relative, same-origin paths; otherwise fall back to `/dashboard`.

#### 16.9.4 Password reset — `/forgot-password` and `/reset-password` (MVP-stretch, pre-launch)

1. From `/login` (only when the flow is enabled), user requests reset instructions by email.
2. The confirmation state is always the same generic message regardless of whether an account exists.
3. The emailed link opens `/reset-password` with a token. User enters and confirms a new password; field hints and show/hide controls apply.
4. Valid token + valid password: password is updated, fields clear, success message shown, user is sent to `/login` with a success banner.
5. Invalid/expired token: clear explanation with `Request a new link` returning to `/forgot-password`.
6. Weak password, mismatch, rate-limit and network errors stay on the page with field and form-level feedback. No email delivery provider is selected by this proposal; it is an implementation choice before public launch.

#### 16.9.5 Creating a new design

1. Entry from dashboard `New design` or the public catalogue: `/catalog` → category card → `/catalog/[categorySlug]`.
2. On model selection, the user selects an active model; the inline detail panel updates on the same route without navigation to a separate detail page.
3. Clicking `Customise` while signed out routes to `/login` with a safe `next` returning to the same category route with the selected model restored. After signing in, the user returns to the selection and clicks `Customise` again — no project is created silently during sign-in.
4. Signed-in `Customise`: button shows “Preparing your workspace…” and is disabled. The UI calls `POST /api/v1/projects { garmentModelId }`.
5. On success: navigate to `/editor/[projectId]`. Editor shell renders immediately; project, pinned model version and default design state load; `editor-core` hydrates Zustand; 2D panels/layers and 3D GLB load with progress. If the 3D model fails, 2D editing still works and a retry/continue-in-2D state is shown.
6. Failure: remain on model selection; show an inline error with `Try again`; do not create duplicates on repeated clicks. **Session expiry (401) follows Section 16.9.12**; no editor state exists yet at this entry point, so normal re-authentication and return behaviour applies.

#### 16.9.6 Uploading and placing an image

1. User chooses `Image` in the editor Tools tab or `Replace image` in Properties. The Asset picker dialog opens with `Upload` and `Your uploads` tabs.
2. Limit helper text displays allowed types and limits from shared constants. Baseline MVP accepts PNG, JPEG and WebP; SVG is not offered (MVP-stretch after sanitisation, Section 16.11.2).
3. In `Upload`, the user selects or drops a file. Client validates type/size/dimensions and shows uploading state with progress (`UploadItem`); the server re-validates regardless.
4. On success, the asset becomes available in `Your uploads`; selecting it adds an image layer to the active panel, fitted proportionally at the original aspect ratio, selected and ready to position. The dialog closes, the editor is dirty, and the 3D preview updates.
5. Images are stored as keys in the private user R2 bucket (`users/{userId}/assets/{assetId}/{safeFilename}`); the design layer references only the asset identifier. On load or replacement, the editor resolves a fresh short-lived signed GET URL. CORS is required so canvas export is not tainted.
6. Existing assets can be reused from `Your uploads` in any project. Originals are used for export rendering.
7. Upload rejection or failure: the specific reason is shown (unsupported type, too large, dimensions, network, registration failure), existing artwork is unchanged and the user can retry. Cancelling or closing leaves the canvas unchanged. Pending unregistered uploads expire server-side.

#### 16.9.7 Editing layers and live 2D→3D feedback

1. User edits on the 2D canvas (select, move, resize, rotate, text edit, shape, image, add/delete) or through Properties (numeric X/Y/W/H/rotation/opacity, text styling, alignment, aspect lock, lock/hide) and Layers (select, reorder via drag or `Move up`/`Move down`, duplicate, hide, lock, delete).
2. Canvas and Layers selection stay synchronised; layer order is topmost-first and corresponds to visual stacking. Edits update the Zustand store in `editor-core`, mark the project dirty immediately and update the 2D canvas without a server request.
3. The active panel's artwork is rendered offscreen and sent to `editor3d` locally. Continuous drags/resizes are debounced; updates commit on pointer-up, text commit or numeric commit. Only the changed panel is re-rendered.
4. While a preview update is pending, the 3D viewport may show a subtle “Updating preview…” indicator; it disappears when committed. The previous preview texture is disposed; artwork is never baked into the shared GLB.
5. Garment material/colour/fabric changes from the Design tab update the 3D scene immediately without re-rendering the 2D panels.
6. Switching panel tabs switches the 2D canvas and layer list and may update the 3D camera to the matching view without unexpectedly cancelling the user's chosen rotation.
7. Element outside the print area or crossing a seam shows a visual warning; snapping/alignment guides remain absent (Post-MVP). Undo/redo covers canvas/layer operations from a bounded per-panel history; unavailable actions are disabled.
8. If 3D is unavailable, all 2D operations, Save, Panel PNG and Spec PDF continue; 3D snapshot export is disabled; saving uses the panel-preview thumbnail fallback.

#### 16.9.8 Manual save and unsaved-changes warning (decided — no autosave in MVP)

1. The first unsaved edit marks the project dirty: the toolbar shows `Unsaved changes`, desktop Save becomes enabled, and the dirty state persists until a successful save. On mobile, Save appears as an available action **only while unsaved changes exist** and is omitted when clean. There is no autosave, periodic save or draft copy.
2. Saving is triggered only by the `Save` button or `Ctrl/Cmd+S` (browser default prevented). Status becomes `Saving…`; Save is disabled while in flight.
3. Client validates the design payload against the shared Zod schema, then sends the save request. Server re-validates with Zod, enforces ownership and writes a new design configuration plus last-saved time.
4. Success: status becomes `Saved`, Save disables (and is hidden on mobile), toast confirms “Project saved”. A project thumbnail is generated from a 3D snapshot; if 3D is unavailable or snapshot generation fails, a panel-preview image is used. Thumbnail upload to the private user R2 bucket is non-blocking and never turns a successful save into a failure.
5. If the user edits while a save is in flight, the response confirms only the version that was sent: the project remains `Unsaved changes` on return. Saving again writes the newer state.
6. Failure: status shows `Save failed` (or returns to `Unsaved changes`) with an inline error/retry; the editor state stays intact; success is never shown unless confirmed. Changing the project name in the top toolbar saves immediately and does not count as dirty design state.
7. Leaving the editor (Back, account-menu navigation, Log out) while dirty opens the unsaved-changes dialog: `Stay` (default focus), `Save & leave` (manual Save then navigate only on success; failure stays with error), or `Leave without saving` (discards in-memory changes). Browser refresh/close uses the native `beforeunload` prompt. No silent discard occurs.

#### 16.9.9 Reopening a project

1. From `/dashboard`, Open or Details → Open loads `/editor/[projectId]`.
2. The latest saved design configuration is loaded; Zustand hydrates panels, layers, transforms, colours, fabric selections, active panel and project notes. There is no unsaved draft from a previous session to restore (no autosave).
3. Image layers resolve their asset identifiers to fresh short-lived signed GET URLs; signed URLs are never stored in saved design state. A missing or failed image shows a layer-level placeholder and non-blocking message, not a crash.
4. The pinned garment model version and manifest load; 3D materials reapply and preview textures regenerate. If 3D fails, 2D editing and saving remain available; the project opens as clean (`Saved`).

#### 16.9.10 Export and download (saved vs unsaved clearly distinguished; source metadata recorded)

1. User clicks `Export` in the editor toolbar. The export modal opens with the source-state panel, export type cards, filename field and disclaimer specified in Section 16.5.8.
2. **If clean:** source shows `Saved version`; export type (default Panel PNG + active panel) and default filename are prefilled; `Generate export` is enabled once the filename is valid. Export metadata uses `source_type = saved` with the current saved design configuration/version.
3. **If dirty:** `Generate export` is disabled until the user explicitly chooses one of:
   - `Save first, then export` — clicking `Generate export` performs manual Save; only after save success does generation use the saved version. Save failure shows the error and no export is generated. Metadata records `source_type = saved` and the newly saved `design_configuration_id`/`design_version`.
   - `Export current unsaved edits` — generation uses live editor state; the project stays dirty afterwards. Metadata records `source_type = unsaved` and a per-export `unsaved_state_id` (UUID) generated for that in-memory source state; no design configuration/version is recorded. The identifier is correlation metadata only and never creates a draft.
4. User may choose Panel PNG, 3D snapshot PNG or Spec PDF. Choosing 3D snapshot while 3D is unavailable/loading keeps it disabled with the reason. Changing type/panel updates the filename only while the user has not manually edited it; `Reset to default` restores the convention. Names are validated client-side and re-sanitised server-side.
5. `Generate export` runs in the modal with step progress (`Generating` → `Uploading` → `Saving to project`) and disabled controls. Any failure shows the failed step with `Try again`/`Cancel`; never a false “ready”.
6. On metadata registration, the server validates `source_type`. For `saved`, it verifies the `design_configuration_id`/`design_version` belongs to the owned project. For `unsaved`, it requires a non-null `unsaved_state_id` and stores null saved-design fields. `unsaved_state_id` is never treated as saved design state or used for restoration.
7. Success shows `Export ready`, the filename, `Download` (fresh short-lived signed URL) and `Done`; the export record is added to the project's history with its source label (`Saved v{n}` or `Unsaved edits`). If the source was current unsaved edits, the success state says so and the editor remains `Unsaved changes`; if save-first was used, the project is clean.
8. Closing the modal refreshes the dashboard export list when next viewed. Downloads from the dashboard drawer always request a fresh signed URL; expired/failed links show row-level loading and retry. No export object is ever exposed through a public URL. GLB export, CMYK/tech packs and custom DPI are not offered.

#### 16.9.11 Project management actions on `/dashboard`

- **Rename:** open dialog → edit → `Save name` → pending state → success updates card + toast; failure keeps dialog open with error. Top-bar project rename in the editor commits immediately to the name only.
- **Duplicate:** busy state on the source card → success adds a copy and shows a toast with `Open`; failure leaves the grid unchanged with an error.
- **Delete:** destructive confirmation naming the project, safe default focus on Cancel → pending state → success removes the card and closes the details drawer if open, with a toast; failure keeps everything in place and shows retryable error.
- **Details & exports:** opens in-page sheet/drawer (not a route); export rows show source label and signed-download flow per Section 16.9.10; empty/loading/error states as Section 16.5.4. Closing returns focus to the triggering menu/card.

#### 16.9.12 Session expiry and re-authentication (unsaved state preserved)

1. If a signed-out user opens a protected route, standard redirect to `/login?next=…`; after sign-in, return to the safe `next` path or `/dashboard`.
2. If a session expires while the editor is open (any protected call returns session-expired/401 — save, upload, export, rename), the failed action stops; the editor does **not** reload, navigate away or clear state. All layers, artwork, selections, notes and the dirty flag remain in memory.
3. A `Session-expired` dialog opens: “Your session has expired. Sign in again to continue saving. Your unsaved changes are still here in this tab.” Primary `Sign in again`; secondary `Not now` lets the user keep working locally offline from the server, but Save/Export/upload remain unavailable until re-authentication.
4. `Sign in again` presents login credentials without unloading the editor tab. **Recommended implementation:** in-page re-authentication dialog using the same fields/validation and `POST /api/v1/auth/login` (approved custom database-backed sessions — P3), which establishes a new fixed-expiry session cookie and CSRF cookie in place. **Fallback if in-page credentials sign-in is not reliable:** open sign-in in a new tab and signal completion back to the original tab (visibility/BroadcastChannel), which stays loaded and preserves unsaved state. The implementation mechanism is confirmed in Phase 6 with the approved custom login flow; the UX requirement is that editor state is never lost.
5. After successful re-authentication, the dialog closes and the user can retry the failed action. Side-effectful actions (save, export, upload registration) are not auto-replayed without the user clicking retry.
6. If the re-authenticated account does not own this project, access is refused without writing anything; in-memory state is kept while the dialog explains the mismatch, allowing sign-out and sign-in with the owning account. Nothing is written to another account's project.
7. `Not now` leaves the status as `Unsaved changes`; leaving while dirty still triggers the unsaved-changes dialog, and browser refresh/close triggers the native warning. No local draft or autosave is created; if the user confirms leaving/reloading, unsaved state is lost.
8. For load-time auth failures (no editor state yet), the normal login redirect applies.

#### 16.9.13 Session-expired export/upload edge

- If expiry occurs after a file was generated or selected but before metadata/privacy confirmation, the same dialog preserves the modal's inputs; after re-authentication the user retries the failed step. No object is made public. If the in-memory generated file cannot be safely preserved across retry, the UI returns to the generating step with a clear message rather than claiming completion.

### 16.10 Accessibility and Responsive Requirements

#### 16.10.1 Accessibility — WCAG 2.2 AA target plus PRD 13.7

All PRD Section 13.7 requirements remain mandatory; this specification adopts **WCAG 2.2 AA** as the design target.

| Area | Requirements |
| --- | --- |
| **Keyboard and focus** | Every action reachable and operable by keyboard in a logical order; visible 2 px focus ring (`--focus-ring`) with 2 px offset; focus is never obscured by sticky headers/toolbars/status bars (2.4.11); route changes move focus to the page heading; skip-to-main link on public/app shells; no keyboard traps outside true modal focus traps |
| **Dialogs, drawers, menus** | Focus moves into overlays, is trapped, and returns to the trigger on close; Esc closes non-destructive overlays; destructive confirms default focus to the safe option; menus/radios/tabs use expected arrow-key patterns |
| **Forms and auth** | Visible labels (no placeholder-only labels); required/optional cues; errors announced and linked with `aria-describedby`/`aria-invalid`; error summary/first-invalid focus on submit; correct autocomplete tokens; password reveal buttons named; paste/password managers supported; no cognitive tests for login (3.3.8); no repeated entry of information already provided (3.3.7); generic auth errors do not leak account existence |
| **Canvas alternatives** | All layer actions available via Layers list and overflow actions (`Move up`/`Move down`, duplicate, hide, lock, delete); all transforms available through numeric Properties fields; selection changes announced via polite live region; instructions and shortcut help available; canvas has an accessible name and description |
| **3D alternatives** | View presets, Reset and zoom `+`/`−`/Fit are real buttons; when the viewport has focus, arrow keys orbit in small increments and `Reset`/`Home` returns to the default view; no function requires pointer orbit, pinch or right-click; 3D error state offers retry and `Continue in 2D` |
| **Dragging alternatives** | Layer reorder has `Move up`/`Move down`; canvas elements have numeric position/size/rotation; opacity has numeric input; splitter is keyboard-resizable and resettable; no path-based or multi-point gestures required (2.5.7) |
| **Target size** | Pointer targets ≥ 24×24 CSS px (2.5.8); touch/mobile controls provide effective hit areas ≥ 44×44 px with adequate spacing even when the visual control is 40 px or smaller (e.g., Button `md`); desktop editor compact controls ≥ 32×32 px; expanded hit areas never overlap adjacent targets; inline links have adequate spacing |
| **Colour and contrast** | WCAG 2.2 AA contrast verified for all token pairs in both themes (Section 16.7.2); non-text boundaries/indicators ≥ 3:1; selection, error, lock, visibility and save status use icon/text/weight plus colour, never colour alone; focus ring visible on both themes |
| **Screen readers / announcements** | Semantic landmarks and heading order; labelled controls; status changes announced politely (save status, upload/export progress, toasts, file chosen, source-state changes); errors announced assertively; toasts never carry the only copy of essential information |
| **Motion and timing** | Honour `prefers-reduced-motion` (non-essential transitions removed); no auto-rotating turntable in MVP, no auto-playing carousels/video, no flashing; loading indicators still convey status without motion; the fixed seven-day absolute session lifetime (over 20 hours, meeting the WCAG 2.2.1 20-hour exception; P8) works alongside Section 16.9.12, which preserves unsaved work and re-authenticates in place |
| **Zoom and reflow** | Public, auth, dashboard, settings and dialogs remain usable at 200% browser zoom; text-based pages reflow at 320 CSS px equivalent without two-dimensional page scrolling; editor provides adaptive fallbacks (Section 16.10.2) rather than claiming full desktop parity on phones |
| **Help and consistency** | Shortcut help is consistently reachable from the status bar; auth error/support guidance uses consistent wording and placement; destructive and save warnings are explicit and consistent |
| **Content** | UK English UI copy; plain, concise error messages; no unexplained technical codes; no production-certified claim for 3D assets or exports |

#### 16.10.2 Responsive breakpoints (authoritative table)

| Viewport | Public / Auth / Dashboard / Settings | Editor |
| --- | --- | --- |
| **< 768 px (mobile)** | Public header condenses to wordmark + ThemeToggle + menu sheet; single-column content; auth card full-width with 16 px margins; dashboard/catalogue/model selection 1 column; settings tabs/stacked sections; horizontal doc scroll avoided at 320 px | **View-first.** 3D preview default with touch rotate/zoom, preset view buttons, Reset and zoom controls; toggle to a **read-only 2D panel preview** (no layer editing, transform handles or tool drawers). Top toolbar: Back, project name, **Save only when unsaved changes exist**, Export and theme/account menu. Notice: “Full editing is available on a larger screen.” Export modal remains usable (Panel PNG and Spec PDF; 3D snapshot when 3D is ready) |
| **768–1023 px (tablet)** | 2-column catalogue/dashboard grid; app sidebar remains a slide-over drawer; auth card centred; settings tabbed/stacked | **Single-pane only.** Segmented `2D \| 3D` toggle chooses the visible workspace pane; **no Split option** in this range. Tools/Layers and Design/Properties open as slide-over drawers sized within the available viewport; full layer/garment editing remains available through those drawers. Touch controls use effective hit areas ≥ 44×44 px; no horizontal overflow |
| **1024–1279 px (smaller desktop)** | App sidebar visible (≈ 232 px); catalogue/dashboard 2 columns; settings sub-nav visible; auth centred | **Split 50/50 default.** Left/right panels start collapsed to 48 px icon rails and open as overlay drawers so the workspace keeps full width; `Split \| 2D \| 3D` available; no fixed pane minimum widths. If the measured workspace cannot present Split with usable controls, automatically enter single-pane and show the visible reason/control |
| **1280–1439 px (desktop)** | App sidebar visible; catalogue/dashboard 3 columns; settings sub-nav visible | **Split 50/50 default.** Left/right panels start collapsed to 48 px icon rails and open as overlay drawers; `Split \| 2D \| 3D` available; same measured fallback as smaller desktop. No fixed pane minimum widths |
| **≥ 1440 px (reference desktop)** | Content page widths capped for readability (≈ 1200–1280 px); sidebar fixed; 3-column grids | **Reference layout:** Split 50/50 default; left panel 304 px and right panel 320 px docked and expanded by default; each collapsible to a 48 px rail; workspace fills remaining width; draggable/keyboard splitter; all controls visible |
| **≥ 1536 px** | Content centred at max width; extra space adds breathing room, not extra cards | Workspace fills viewport; extra width goes to the 2D/3D panes; docked side panels stay compact |

- Mobile layouts use dynamic viewport units and internal pane scrolling; no horizontal page scroll.
- Touch devices use effective hit areas ≥ 44×44 px and visible controls instead of hover-only hints; hover tooltips remain an enhancement for pointer devices. Visual component height (e.g., 40 px for Button `md`) may be smaller than the effective hit area, which must be at least 44×44 px without overlapping adjacent targets (Sections 16.7.4 and 16.8.1).
- The editor specifies no arbitrary minimum pane widths. The 768–1023 px tablet single-pane rule is deliberate; adaptive thresholds above 1024 px are validated during Phase 3/6 testing against real browsers/devices.

#### 16.10.3 Loading, empty, error and feedback patterns

| State | Standard pattern |
| --- | --- |
| **Loading** | Editor shell and page chrome render first; page-level content uses `Skeleton` placeholders; 3D model load, file upload and export use labelled progress; button actions use inline spinners with disabled state; no blank screens or unexplained waits |
| **Empty** | `EmptyState`: restrained icon, short title, one-sentence explanation and clear next action; never fake projects, fake exports or placeholder charts. Covered: dashboard, catalogue, category models, editor layers, export history, Properties with no selection |
| **Error — field/form** | Inline field errors on blur/submit; form-level `Alert` for server/network failures; focus moves to error summary or first invalid field; user input preserved (passwords never repopulated) |
| **Error — section/page** | Section errors use an inline `Alert` with `Try again`; page load failures use a full-state message with navigation recovery; route errors use the error boundary; 404/403 use not-found wording without leaking ownership |
| **Error — action** | Toast or inline error near the action; transient failures retryable; failed saves/exports never report success; destructive failures keep dialogs open |
| **Success** | Persistent state change where it matters (save status, filename, selected theme, updated card) plus optional concise toast (~4 s for success); aria-live announcement |
| **Session expiry** | Section 16.9.12: keep editor state, show `Session-expired` dialog, re-authenticate without unloading tab, require retry of failed action |
| **Network/offline** | Action shows a clear failure with retry; editor keeps in-memory state; no silent data loss; offline status text in the save area if a request fails |
| **Reduced motion** | Shimmer/spinner animation minimised or static while labels/progress remain; transitions reduced to instant state changes |
| **Toast rules** | Success auto-dismiss ~4 s; errors persist until dismissed or a retry action is taken; no essential information exists only in a toast; stacked max 3 visible |

### 16.11 MVP, MVP-Stretch, Post-MVP and Future Scope

Scope labels are mutually exclusive (full legend in Appendix B):

- **MVP** — required for the first working version (roadmap Phases 1–6 plus essential Phase 10 launch checks).
- **MVP-stretch** — not required for the first working version; attempted only after the core MVP is stable. Password reset is the pre-launch exception: it is MVP-stretch but must ship before public launch.
- **Post-MVP** — scheduled after MVP in the existing roadmap (Phases 7–9 and beyond); not MVP or MVP-stretch.
- **Future** — long-term/exploratory and not scheduled in the current roadmap.
- **Deferred, no committed phase** — founder-deferred item (email verification, Q3) that is not MVP, MVP-stretch, Post-MVP or a committed Future item.

#### 16.11.1 MVP UI scope (Phases 2–6)

| Area | Included UI |
| --- | --- |
| **Screens and routes** | Landing (`/`); Login and Registration (`/login`, `/register`, guest-only); Dashboard (`/dashboard`, including project management and in-dashboard Details & exports drawer); Catalogue (`/catalog`); Garment model selection (`/catalog/[categorySlug]` with inline detail panel); Editor (`/editor/[projectId]`); Settings (`/settings`); 404/access-denied and route-error states. No `/dashboard/projects`, no project-detail route and no separate model-detail route |
| **Visual system** | Hybrid Professional SaaS + Creative Design Studio direction; temporary Atelier Ink palette; complete Light and Dark themes, default Light, manual switching; System-following theme excluded; Geist Sans, Instrument Serif (landing accents only), JetBrains Mono and Lucide outline icons; shared component inventory from Section 16.8.1; 4:3 thumbnails |
| **Navigation** | Public header for landing/catalogue/model selection; minimal auth header; signed-in app shell for Dashboard and Settings; distraction-free editor top toolbar; responsive mobile navigation drawer/sheet |
| **Authentication UI** | Login (generic errors, rate-limit feedback, password show/hide, optional `next` redirect); Registration (display name, email, password, confirm password; separate server registration creates no session, then custom login or `/login` redirect — P3). No social login buttons, no “Remember me”, no terms checkbox until legal copy exists. No email verification UI (Q3) |
| **Dashboard** | Project grid with 4:3 thumbnails (3D snapshot, panel-preview fallback, neutral placeholder); quiet usage counts (projects, uploaded assets); actions Open in editor, Details & exports, Rename, Duplicate, Delete; export history list with source label and per-row signed Download; empty/loading/error states. No search, filter, sort, folders or tags in MVP |
| **Catalogue and model selection** | Active categories only; 4:3 category cards; active models only on `/catalog/[categorySlug]`; inline selected-model detail (preview, views, panels/print areas, colour/fabric summaries) with `Customise`; guest sign-in return preserving selected model; no fake future-category tiles; neutral future-product text on landing |
| **Editor workspace** | Desktop-first full-viewport layout; Split 50/50 default; collapsible left/right panels; top toolbar with Back, inline project name, Undo/Redo, save status, Save and Export, overflow menu (Theme, Dashboard, Settings, Log out); tools `Select`, `Image`, `Text`, `Shape`; Layers with select, reorder (drag + Move up/down), show/hide, lock, duplicate, delete; per-panel undo/redo; canvas zoom/fit; panel tabs from manifest; 3D view presets, reset and zoom buttons; keyboard orbit when the viewport is focused; orbit/pinch/scroll controls; 2D/3D error and loading states; status bar; Shortcuts help |
| **Customisation controls** | Garment colour per manifest material slot: curated palette + validated hex + reset; 2–3 fabric/material presets for the T-shirt; text properties (content, bundled font, size, colour, bold/italic, alignment, line height); image aspect lock/transform; simple shapes; numeric X/Y/W/H, rotation and opacity; Project notes textarea in the Design tab (single location; feeds Spec PDF and saved state) |
| **Asset upload UI** | Asset picker with Upload and Your uploads tabs; PNG/JPEG/WebP; client + server type/size/dimension validation; presigned direct upload with progress; private storage and short-lived signed GETs with CORS; layer stores asset reference only; reuse across user's projects; failure/cancel states |
| **Saving and thumbnails** | **Manual Save only**; Save button and `Ctrl/Cmd+S`; save statuses; unsaved-changes dialog with `Stay`, `Save & leave`, `Leave without saving`; native `beforeunload` prompt; thumbnail from 3D snapshot with panel-preview fallback; thumbnail failure never blocks save; **no autosave, no periodic save, no draft copy**. On mobile Save is presented only when unsaved changes exist |
| **Export UI** | Export modal with saved/unsaved source distinction (`Save first, then export` vs `Export current unsaved edits`), Panel PNG, 3D snapshot PNG, Spec PDF; editable filename using `{project-slug}-{export-type}-{panel-if-applicable}`; validation and reset-to-default; progress steps; source metadata (`source_type` plus saved design configuration/version or `unsaved_state_id`); private upload + PostgreSQL metadata; fresh signed download; export history with source label in dashboard drawer; honest design-preview labelling |
| **Settings** | Profile: editable display name, **read-only email**, Save changes, Sign out; Security: change password with generic errors; Appearance: Light/Dark preview cards applying immediately and persisting (account sync for signed-in users with device fallback — Q1). No email-change control, no notification/billing/language/account-deletion controls |
| **Responsive** | Desktop/tablet editor as specified in Section 16.10.2; mobile editor **view-first** with 3D preview, touch rotate/zoom, view and zoom controls, reset, read-only 2D panel preview, Back, project name, Save only when unsaved changes exist, Export and theme/account menu; no layer editing; notice that full editing needs a larger screen |
| **Accessibility** | WCAG 2.2 AA design target while retaining all PRD 13.7 requirements; keyboard paths, focus management, canvas/3D alternatives, numeric/drag alternatives, target sizes, contrast checks, reduced motion, screen-reader announcements |
| **Feedback and recovery** | Loading skeletons/progress, empty states, inline/form/page errors, toasts, session-expiry dialog preserving unsaved editor state, per-action retry, not-found-style access denial |
| **Theme persistence** | Immediate apply across every page; same-browser/device persistence for guests/signed-out and pre-profile fallback; account-synced `users.theme_preference` for signed-in users (Q1) |
| **Catalogue management** | No admin UI in MVP; seed scripts and asset-upload scripts remain the management method (D14) |

#### 16.11.2 MVP-stretch (optional after core MVP is stable; password reset is a pre-launch requirement)

| Item | UI status |
| --- | --- |
| **Forgot password / reset password** | **MVP-stretch, required before public launch.** Fully designed in Sections 16.5.3 and 16.9.4; implementation required before public launch; email provider not chosen yet. Until implemented, the login page hides `Forgot password?` |
| **Optional second T-shirt model or one additional category asset** | Uses existing catalogue/model-selection UI unchanged |
| **SVG upload with sanitisation** | PRD 12.2 lists this stretch item; no SVG control is shown in the baseline Asset picker. Add only after robust sanitisation and validation are implemented |
| **Letter spacing / text stroke** | Optional MVP-stretch item subject to implementation feasibility; not baseline controls (Section 16.6.5). If promoted, add using existing Properties patterns |

> Email verification is not an MVP-stretch item; it is deferred with no committed phase (Section 16.11.5).

#### 16.11.3 Post-MVP UI (scheduled in the existing roadmap; excluded from MVP)

- Expanded initial catalogue: jeans, cargo pants and joggers (Phase 7); hoodies and shirts (Phase 8).
- Outfit builder / combined outfit view (Phase 8).
- Saved design history/versions and a small template gallery (Phase 9, if time allows).
- GLB export with baked design (Phase 9 candidate, subject to validation; PRD 3.14).
- Dashboard search, filtering, sorting, tags, folders, bulk actions and list/grid view toggle.
- Autosave indicator / periodic draft save.
- Layer rename (PRD 3.10), snapping/alignment guides (PRD 5.2), turntable auto-rotation (PRD 6.4).
- Advanced fabric controls: fabric tinting combined with patterns, more fabrics, texture-scale control, expanded fabric previews (PRD 3.7/6.8).
- Social login/OAuth account UI (PRD 3.1).
- Admin catalogue UI (PRD 12.3 / D14).
- Full phone layer editing — not required for MVP; mobile remains view-first.
- Email address change — not in current PRD; remains unavailable in MVP.

#### 16.11.4 Future UI scope (not scheduled in the current roadmap)

- **System-following theme option** (follow OS appearance) — not shown in MVP.
- **Future product categories** (dresses, jackets, activewear, kidswear, uniforms; shoes, caps, bags/backpacks and other accessories) reuse the same manifest-driven screens; no category-specific conditionals are introduced now. Scheduled categories (jeans, cargo pants, joggers in Phase 7; hoodies and shirts in Phase 8) are Post-MVP, listed in Section 16.11.3.
- **Advanced sewing pattern editor, cloth simulation controls, professional production export UI (CMYK checks, bleed, tech packs, printable patterns), server-side export generation, AI-assisted layout suggestions, template marketplace, virtual try-on on avatars, collaboration/sharing, teams/organisations, comments, billing, onboarding tours, native mobile apps** — PRD Section 14 Future enhancements; not part of MVP or the scheduled Post-MVP phases.
- Other deferred enhancements remain candidates for later phases only through explicit PRD updates.

#### 16.11.5 Deferred with no committed phase

- **Email verification screens and flow** — deferred to a later authentication/email phase (founder decision Q3, Section 16.1); not part of this Phase 2 specification. It is not MVP, MVP-stretch, Post-MVP or a committed Future roadmap item; revisit only through an explicit PRD update.

### 16.12 Pre-launch Dependencies, Consistency Audit and Status

#### 16.12.1 Pre-launch and verification dependencies

These are open implementation/verification items, not unresolved Phase 2 approval questions.

| Dependency | Owner phase | Completion condition |
| --- | --- | --- |
| Final logo/brand assets; Privacy Policy, Terms and support contact/pages | Before public launch (Q5) | Genuine content supplied and reviewed; only then add these links to headers/footers. Temporary wordmark/Atelier Ink remain until then |
| Contrast verification for Atelier Ink tokens (Light and Dark) | Phase 3 | Every semantic text/UI pair meets WCAG 2.2 AA; adjusted values recorded in Section 16.7.2 and Section 13.7 |
| Font and icon licences (Geist Sans, Instrument Serif, JetBrains Mono, Lucide) | Phase 3 | Licences verified and self-hosted/bundled fonts confirmed |
| Responsive thresholds and tablet single-pane behaviour | Phase 3/6 | Verified in real browsers/devices at 320, 768, 1023, 1024, 1280, 1440 and 1536 px widths; no horizontal overflow; Split fallback measured |
| Password reset flow and email delivery | Before public launch (MVP-stretch) | Provider selected and configured; flow enabled; `/login` shows `Forgot password?` only once live |
| Account-synced theme preference | Phase 3/6 | `users.theme_preference` migration, authenticated preference endpoint and device fallback implemented and tested |
| Fabric.js D1 validation prototype | Phase 2/3 | Required prototype passes; outcome recorded in Appendix B |
| Custom database-session implementation checks (P3; D4 validation outcome recorded) | Phase 3 | Registration/login/logout/session/me endpoints, SHA-256 token hash only, cookie flags, CSRF, fixed seven-day expiry, revocation/rotation, rate limiting and password-change outcomes verified; no Auth.js package |
| Session-retention/purge policy approval | Phase 10, before production launch | Founder approves the policy required by Section 8.7 (retention windows, purge mechanism, safe deletion criteria, metadata, backups/restores, monitoring); no automatic deletion in Phases 3–6 |
| Print-area UV validation (D8) and budget finalisation (D5) | Phase 4 | Recorded pass/fail and final budgets per Appendix B |

#### 16.12.2 Consistency audit summary

- **Routes:** no `/dashboard/projects`, no `/dashboard/projects/[projectId]` and no separate model-detail route. `/dashboard` owns project management plus the Details & exports drawer; `/catalog/[categorySlug]` owns model selection with inline details.
- **Export naming and metadata:** one filename convention (`{project-slug}-{export-type}-{panel-if-applicable}.{ext}`); saved/unsaved source choice is consistent across Section 16.5.8, Section 16.9.10 and PRD Sections 8.3, 8.5, 8.9.6 and 9.2. Every export records `source_type`, plus either the saved design configuration/version or `unsaved_state_id`.
- **Responsive behaviour:** one authoritative table in Section 16.10.2 and matching PRD Section 13.4. Tablet 768–1023 px is single-pane only; Split is default on desktop with collapsed rails/overlays below 1440 px and no arbitrary pane minimum widths.
- **Mobile Save:** Save is an available mobile action only while unsaved changes exist (Q2); when clean it is omitted. Desktop Save remains visible but disabled when clean.
- **Scope:** classification is mutually exclusive and follows the roadmap. MVP baseline includes simple shapes but excludes layer rename, dashboard search/filter/sort/folders/tags, autosave, snapping guides, turntable auto-rotation, advanced fabric controls, social login, admin UI, SVG upload, letter spacing/stroke and System theme as stated in Section 16.11. Layer duplicate, manual Save, unsaved warning, simple shapes, aspect lock, project notes, read-only email, account-synced theme and export history are retained. Post-MVP (roadmap Phases 7–9) includes jeans/cargo pants/joggers, hoodies/shirts, outfit builder, saved design history/versions, small template gallery and the GLB export candidate. Future covers unscheduled Section 14 items (including template marketplace, sharing, teams, comments, try-on, production exports). Email verification is deferred with no committed phase (Q3, Section 16.11.5).
- **Data model and timestamps (P1/P5):** all tables use UUID primary keys with UUID relationships; saved designs use dedicated immutable `design_configurations` rows (one per manual save), not embedded JSONB on `projects`; saved-source exports reference the exact configuration row/version through `exports.design_configuration_id`, with database/application constraints for saved versus unsaved source. `textures` is normalised; no `print_areas` table is created initially (manifest JSON is authoritative). Append-only `design_configurations` and `exports` intentionally omit `updated_at`; **`sessions` is mutable** with `revoked_at` and `updated_at`, unique indexed SHA-256 `token_hash`, fixed seven-day `expires_at` and no sliding renewal. No automatic session deletion occurs in Phases 3–6; a retention/purge policy requires Phase 10 approval before production launch (Sections 9, 9.2, 9.3, 9.4).
- **Accessibility:** keyboard orbit via arrow keys when the 3D viewport is focused is an MVP requirement across Sections 6.3, 13.7, 16.6.4, 16.6.9 and 16.10.1; touch/mobile controls provide ≥ 44×44 px effective hit areas even where a visual component (e.g., Button `md`) is 40 px.
- **Cross-references:** session-expiry cross-reference corrected to Section 16.9.12 (Section 16.9.5 step 6); export/upload expiry edge is Section 16.9.13; editor responsive references point to Section 16.10.2; accessibility references point to Section 16.10.1 and PRD 13.7.
- **Terminology:** UK English is used in this specification and updated text (**Colour**, **Catalogue**, **Customise**); fixed route paths and code identifiers (e.g., `/catalog`, `colorHex`) are unchanged. 3D previews and exports are consistently described as design previews, not production-certified outputs.
- **Phase 3 approvals and limits (P1–P9):** UUID keys, two R2 buckets, custom hashed-token sessions with CSRF/password-change rules and future retention policy, approved P4 dependencies, normalised textures/no `print_areas` table, approved endpoints with `{ data }` success envelope and cursor pagination, Neon-backed rate limiter, P8 limits and P9 repository/CI/Vercel root are recorded in Sections 7–9, 11 and Appendix B. Password-change cookie failure forces re-login with the new password and never auto-retries an indeterminate request.
- **Decision records (D1–D14, Q1–Q6, P1–P9):** P1–P9 are recorded as approved Phase 3 plan decisions. D4's provisional Auth.js preference was resolved by the explicitly approved custom-session fallback (P3); the other D1–D14 decisions and all Q1–Q6 decisions are preserved. Additive Q1–Q5 data/UI records (`theme_preference`, export source metadata) do not alter the architecture decisions.

#### 16.12.3 Status

- **Approval status:** Founder decisions Q1–Q6 are recorded (Section 16.1 and Appendix B). No Phase 2 UI/UX approval questions remain open. Approved Phase 3 plan decisions P1–P9 and the session/CSRF/retention clarifications are recorded in this version (Appendix B).
- **PRD status:** Draft v1.5 — Phase 2 UI/UX Specification and approved Phase 3 Technical Plan recorded, with the post-audit consistency corrections retained.
- **Artifacts:** No application code, UI components, prototypes, packages, secrets, git repositories or cloud resources were created or installed. Only `documentation/project-requirements.md` was modified.
- **Next step:** Phase 3 implementation has not started; it requires a separate instruction after this documentation update. Phase 2 validation items and pre-launch dependencies in Section 16.12.1 remain tracked until completed.

---

## Appendix A — Glossary

| Term | Meaning |
| --- | --- |
| GLB / glTF | Binary / JSON format for 3D scenes and models; glTF 2.0 is the delivery standard for garments |
| PBR | Physically Based Rendering; material model using base colour, metalness, roughness, normal maps |
| UV mapping | Mapping from 2D texture coordinates to points on a 3D mesh surface |
| Print area | A defined region on a garment where artwork can be placed, with corresponding UV bounds and 2D panel dimensions |
| Panel | A 2D editable surface (e.g., front, back) corresponding to one or more print areas |
| Manifest | JSON file describing a garment model's panels, print areas, material slots and defaults |
| LOD | Level of Detail; simplified versions of a mesh used at greater distances for performance |
| KTX2 / Basis | GPU-compressed texture container/format supported by modern browsers via loader libraries |
| Draco / Meshopt | Geometry compression techniques for glTF |
| Presigned URL | A time-limited URL granting temporary upload/download access to object storage without exposing credentials |
| Signed GET URL | A short-lived, time-limited URL issued by the API (via the storage adapter) to read a private object after authentication and ownership checks |
| Print-area UV island | A dedicated non-overlapping UV region on a 3D garment mesh reserved for a panel's artwork texture, declared in the garment manifest (Decision D8) |
| R3F / Drei | React Three Fiber / `@react-three/drei` helper library for Three.js in React |
| Zustand | Small React state-management library approved for the persisted `editor-core` design state (Decision D7) |
| Zod | TypeScript schema validation library approved as the single validation library for API inputs, `design_state` and manifests (Decision D13) |
| JSONB | PostgreSQL binary JSON column type supporting indexing and operators |

---

## Appendix B — Requirement Status Legend, Decision Register and Change Log

### Status Legend

**Requirement status:**

- **MVP** — required for the first working version.
- **MVP-stretch** — not required for the first working version; attempted only after the core MVP is stable. Password reset is an MVP-stretch item that must still ship before public launch.
- **Post-MVP** — scheduled for later roadmap phases (currently Phases 7–9 and beyond); not MVP or MVP-stretch.
- **Future** — long-term/exploratory; not scheduled in the current roadmap.
- **Out of scope** — explicitly not planned for the current horizon.
- **Deferred — no committed phase** — founder-deferred item outside the four roadmap scope classifications; currently only email verification (Q3, Section 16.11.5).

Every roadmap feature has one scope classification. Items scheduled in Phases 7–9 are Post-MVP, not Future; email verification is deferred with no committed phase (Section 16.11.5).

**Decision status:**

- **Approved** — confirmed direction for the MVP. Changes require explicit approval and a Decision Register update.
- **Approved — validation pending** — approved architectural/implementation direction whose correctness or setup still has a listed implementation validation task. The task confirms the implementation; it does not reopen the decision unless the check fails.
- **Provisional** — preferred direction, not yet final. It becomes Approved only after its listed validation task succeeds and the result is recorded here. If validation fails, work stops and the documented fallback is proposed for approval.
- **Validation task** — an implementation check that still requires evidence (test, measurement, smoke check or human inspection). It is distinct from an approved architecture decision.

### Decision Register

Decisions D1–D5 were recorded in v1.1. Decisions D6–D14 were approved in Phase 1 (Architecture Planning) and are recorded below. Approved decisions are settled and changes require explicit approval; the provisional decisions remaining open are D1 (Fabric.js) and D5 (3D/print budgets). The original provisional D4 preference for Auth.js Credentials was resolved in v1.5: D4's validation outcome and the explicitly approved custom database-session fallback (P3) are recorded below, and D4's history is retained. The implementation checks in Section 8.11 remain tracked. Phase 2 founder decisions Q1–Q6 are recorded in Section 16.1 and summarised below; they do not modify D1–D14. Approved Phase 3 plan decisions P1–P9 are recorded after Q1–Q6.

| ID | Decision | Direction | Status | Validation / next step | PRD sections |
| --- | --- | --- | --- | --- | --- |
| D1 | 2D canvas engine | **Fabric.js** preferred; **Konva.js** is the fallback only if validation fails | **Provisional** | Phase 2/3: small React prototype must pass image transform, text editing, layer reorder/hide/lock, JSON serialize + reload, transparent PNG export. Outcome recorded here. | 5.9, 7.1, 7.3, 11 (Phase 2, 6) |
| D2 | ORM / migrations | **Prisma** | **Approved** for MVP | Implementation in Phase 3: initial schema and migration for core entities. | 7.1, 7.5, 7.6, 9, 11 (Phase 3) |
| D3 | Object storage, database and hosting | **Cloudflare R2** object storage, **Neon PostgreSQL**, **Vercel** for Next.js hosting; storage accessed only through an **S3-compatible abstraction** | **Approved** | Implementation in Phase 3: provision R2 buckets/CORS, Neon pooled + direct URLs, Vercel dev deployment; storage smoke test through the adapter. This is setup verification, not an open decision. | 7.1, 7.5, 7.6, 7.7, 8.1, 8.3, 9, 11 (Phase 3) |
| D4 | Authentication | **Approved outcome — custom database-backed sessions (P3)**, not Auth.js. The original provisional preference was Auth.js Credentials with database-backed sessions; the validation outcome is that Credentials' documented constraints require JWT sessions and do not natively provide the required database-backed, hashed-token, revocable sessions. The founder explicitly approved the custom-session fallback. **Registration remains a separate secure server-side flow** (`POST /api/v1/auth/register` → `server/auth` service → Prisma), creates no session and uses no Auth.js package. | **Approved — custom-session fallback (D4 resolved)** | Phase 3: implement P3 per Section 8.7 — 256-bit opaque token with only its SHA-256 hash stored in `sessions.token_hash`, fixed seven-day expiry, revocation/rotation, cookie flags, session-bound CSRF with key rotation, Argon2id Vercel-runtime verification or bcrypt fallback, password-change outcomes and rate limits. D4 validation outcome is recorded; remaining work is implementation testing, not an open architecture decision. | 3.1, 4.2, 7.1, 7.5, 8.3, 8.7, 8.9.1, 9, 10.3, 11 (Phase 3), Appendix B (P1–P9) |
| D5 | 3D and print budgets | **Medium budgets as the initial target** (not a final fixed specification) | **Provisional — finalize in Phase 4** | Phase 4: after the first T-shirt model is tested on target devices, finalize triangle counts, texture sizes, compression settings and print-area resolution standards; update Sections 8.4, 8.5, 13.6 and this register. | 6.12, 8.5, 11 (Phase 4), 13.6, 15 (R5) |
| D6 | Application shape and module architecture | **Single Next.js application** with modular architecture: `app/` route groups, `modules/*` feature modules, `server/services`, `server/storage` adapter, `server/auth`, `shared/`; thin route handlers only | **Approved** | Phase 3: create the proposed structure (Section 8.10) and enforce dependency rules in review. Implementation check only. | 7.1, 7.5, 7.8, 8.1, 8.2, 8.3, 8.10, 11 (Phase 3) |
| D7 | Editor state management | **Zustand** in `editor-core` for persisted serializable design state; transient 3D scene and camera state kept separate/local to `editor3d` | **Approved** | Phase 6: store serialization/hydration round-trip tests; verify camera/scene state is not written to saved design state. | 5.9, 6.12, 7.1, 8.2, 8.9.4, 8.9.5, 12.1 |
| D8 | 3D print-area UV strategy | **Dedicated print-area UV islands** declared in each garment manifest (no floating decal meshes) | **Approved architecture — validation pending** | Phase 4: validate correctness using a **real T-shirt GLB and print test textures** (orientation, flip, scale, stretch, seams) through the 2D→3D pipeline; record pass/fail. Failure → document and propose revision for approval. Not production-certified. | 6.9, 6.10, 8.4, 8.9.4, 8.11, 11 (Phase 4), 15 (R2, R3) |
| D9 | Private user assets | User uploads kept **private in Cloudflare R2**; accessed only via **short-lived signed GET URLs** issued after auth/ownership checks; never exposed through public URLs | **Approved** | Phase 3/6: verify the private user bucket (P2), signed URL expiry, ownership enforcement and CORS for 2D canvas/3D loading. Implementation check only. | 3.8, 7.1, 7.7, 8.1, 8.3, 8.5, 8.7, 8.9.3, 9, 12.1 |
| D10 | Export handling | Exports generated **in the browser**, uploaded to **private R2 storage**, with **export metadata maintained in PostgreSQL**; downloads via short-lived signed URLs | **Approved** | Phase 6: verify export generation, presigned upload, `exports` metadata record and signed download; confirm exports are labelled design previews, not production-certified. | 3.14, 4.2, 5.9, 7.1, 8.3, 8.5, 8.9.6, 9 (exports), 12.1 |
| D11 | Project thumbnails | Generated from a **3D snapshot** on save, with a **panel-preview fallback** if 3D rendering fails or is unavailable | **Approved** | Phase 6: test normal 3D snapshot path and forced fallback path; thumbnail upload failure must not block project save. | 3.13, 4.2, 8.2, 8.5, 8.9.5, 12.1 |
| D12 | Save behaviour | **Manual Save only** with an **unsaved-changes warning**; **no autosave in the MVP** (autosave remains Post-MVP) | **Approved** | Phase 6: save/reload round-trip and unsaved-changes warning tests. Autosave is out of MVP scope. | 3.13, 4.2, 4.3, 8.2, 8.9.5, 12.1, 12.3 |
| D13 | Validation library | **Zod** as the single validation library for API inputs, `design_state` and garment manifests (shared client/server schemas) | **Approved** | Phase 3–4: valid/invalid payload and manifest validation tests; scripts validate manifests before upload. | 5.9, 6.12, 7.1, 7.5, 8.3, 8.4, 8.8, 8.9.5, 8.10, 9.4 |
| D14 | Catalogue management in MVP | **Seed scripts** and an **asset-upload script** manage categories, models, materials, textures and reviewed assets; **admin UI remains outside the MVP** (Post-MVP) | **Approved** | Phase 3: run seed and asset-upload scripts against dev Neon/R2; confirm manifests validate. No admin UI built in MVP. | 3.3, 7.5, 8.3, 8.10, 8.11, 12.1, 12.3 |

#### D5 Initial Target Values (starting point only)

| Budget item | Initial medium-budget target | Finalization task (Phase 4) |
| --- | --- | --- |
| Garment triangles | ~50k–100k per T-shirt | Set the maximum after measuring frame rate and load time |
| Preview panel texture | ~2048×2048 per panel | Confirm size and generation frequency |
| GPU texture memory (preview) | ≤ ~256 MB | Measure on low-end and mid-range devices |
| Print-area export resolution | Provisionally ~300 DPI at physical print size, capped at ~4096 px on the long edge | Confirm print-area pixel dimensions from the first T-shirt manifest |
| Compression | Draco/Meshopt geometry; KTX2/Basis textures with fallbacks | Confirm loaders, fallback texture sizes and visual quality |

#### Phase 2 Planning Decisions (Q1–Q6)

Founder decisions recorded in Section 16.1; they do not modify architectural decisions D1–D14.

| ID | Decision | Recorded outcome | Status |
| --- | --- | --- | --- |
| Q1 | Theme preference persistence | **A** — account-synced Light/Dark preference for signed-in users (`users.theme_preference`), with device persistence as fallback; no System option in MVP | Approved — recorded in v1.3 |
| Q2 | Mobile editor actions | **A** — view-first mobile editor with Back, project name, Save only when unsaved changes exist, Export and theme/account menu; no layer editing | Approved — recorded in v1.3 |
| Q3 | Email verification UI | **A** — defer email verification UI to a later authentication/email phase; password reset remains designed and required before public launch | Approved — recorded in v1.3 |
| Q4 | Project details and export history | **A** — keep details and export history inside the `/dashboard` Details & exports drawer; no separate project-detail route | Approved — recorded in v1.3 |
| Q5 | Branding, legal and support content | **A** — temporary branding and omit legal/support links until genuine content is supplied; final brand assets, legal pages and support contact are pre-launch dependencies | Approved — recorded in v1.3 |
| Q6 | Recording the Phase 2 specification | **A** — approve recording the corrected Phase 2 UI/UX specification in the PRD | Approved — recorded in v1.3 |

#### Approved Phase 3 Technical Plan (P1–P9)

Approved by the project founder and recorded in v1.5; these decisions are settled and must not be reopened without explicit approval. They do not add product features or change Q1–Q6.

| ID | Decision | Approved direction | Status |
| --- | --- | --- | --- |
| P1 | Database primary keys | **UUID primary keys** for every table, with matching UUID foreign-key relationships (P5). | Approved — recorded in v1.5 |
| P2 | R2 bucket topology | **Two R2 buckets per environment:** a public catalogue bucket for published runtime garment files only, and a private user bucket (no public access) for user uploads, exports and project thumbnails. `.blend`/source files remain outside the public bucket in a private source archive. | Approved — recorded in v1.5 |
| P3 | Authentication, sessions, CSRF and password change | **Custom database-backed sessions in `server/auth`; Auth.js is not used.** Registration remains separate (`POST /api/v1/auth/register`, creates no session). Login issues a 256-bit opaque token; only its SHA-256 hash is stored in unique indexed `sessions.token_hash`; fixed seven-day absolute expiry with no sliding renewal; `revoked_at` revocation; logout revokes; password change verifies the current password, rehashes, revokes other sessions and rotates the current session/cookie transactionally; future password reset revokes all sessions. Cookie flags: `HttpOnly`, `Secure` in production, `SameSite=Lax`, `Path=/`, no `Domain`, `Max-Age` aligned to the fixed lifetime; no tokens in browser storage/URLs/logs. CSRF: HMAC-signed double-submit token (non-`HttpOnly` cookie + `X-CSRF-Token`) with nonce, key ID, expiry and session binding; same-origin/Origin checks on public auth; fail-closed server-side verification with keys and session-binding state kept server-side; invalidate on logout/expiry/revocation/rotation; per-environment server-side HMAC keys with planned current/previous rotation and emergency invalidation. Password-change commit plus undelivered new cookie forces re-login with the new password; no automatic retry of an indeterminate request. P3 owns password hashing: **Argon2id after actual Vercel runtime verification, or bcrypt strong-cost fallback if verification fails**. | Approved — recorded in v1.5 (resolves provisional D4) |
| P4 | Non-authentication dependencies | **Only the approved non-auth library set:** S3-compatible client/presigner packages inside `server/storage`; a browser PDF library (`pdf-lib` or an equivalent verified browser PDF library); a lightweight image header/dimension parser; `lucide-react`; and build/test/formatting tooling (Vitest, React Testing Library, Playwright, ESLint, Prettier, `tsx`). **No Auth.js package.** **Password hashing belongs exclusively to P3**, not P4. No initial UI/drag-and-drop library; D1 still governs Fabric.js/Konva.js. | Approved — recorded in v1.5 |
| P5 | Database details and constraints | **Normalised `textures`** table linked to materials; **no initial `print_areas` table** (manifest JSON is the source of truth); UUID primary/foreign keys; immutable append-only `design_configurations` and `exports` keep their existing rules, with unique `(project_id, version)` and database/application export source-type constraints (saved exports require the exact `design_configuration_id` + `design_version` with null `unsaved_state_id`; unsaved exports require `unsaved_state_id` with null saved fields). **`sessions` is mutable:** add `revoked_at` and `updated_at`, unique indexed `token_hash`, `user_id` index; it is removed from the append-only exception. Internal Neon technical table for P7. | Approved — recorded in v1.5 |
| P6 | API surface and envelopes | **Approved endpoint set** recorded in Section 8.3, including `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/session`, `GET/PATCH /api/v1/me`, `PATCH /api/v1/me/password`, `PATCH /api/v1/me/preferences`, `GET /api/v1/projects/:id/exports`, `GET /api/v1/projects/:id/exports/:exportId/download-url`, plus registration, catalogue, projects, exports, uploads, assets and health routes. Success envelope **`{ data: ... }`**; errors `{ error: { code, message, details? } }`; list endpoints use opaque **cursor pagination** returning `{ data: [...], nextCursor: string \| null }`. | Approved — recorded in v1.5 |
| P7 | Rate limiting implementation | **Neon-backed database rate limiter** using one small internal non-domain technical table; thresholds environment-configurable; applies to registration, login, password change, presign/upload and export registration; shared state across serverless instances with no additional vendor. | Approved — recorded in v1.5 |
| P8 | Initial operational limits | Initial upload caps **10 MB per image and 4096×4096 px** (configurable); **5-minute presigned PUT** lifetime; **10-minute signed GET** lifetime for private assets, exports, thumbnails and export downloads (configurable); **fixed seven-day absolute session lifetime** (no sliding renewal); configurable rate-limit thresholds. These are initial limits, not final D5 3D/print budgets. | Approved — recorded in v1.5 |
| P9 | Repository, CI and deployment root | **Git repository at workspace root**, a **CI workflow** at that root, and **Vercel Root Directory `source-code/`** for the Next.js app/API. Setup is not executed by this documentation task. | Approved — recorded in v1.5 |

### Open Validation Tasks (tracked, not yet complete)

| Task | When | Resolves | Completion condition |
| --- | --- | --- | --- |
| Fabric.js 2D editor prototype | Phase 2/3 | D1 (confirm provisional engine) | Prototype passes the listed features and the outcome is recorded in the Decision Register |
| Custom database-session implementation check (P3; D4 outcome already recorded) | Phase 3 | P3 (implementation check only; not an open architecture decision) | Registration/login/logout/session/me routes work; only SHA-256 token hashes stored; cookie flags and CSRF (including rotation/invalidation) verified; fixed seven-day expiry, revocation and password-change rotation/forced-relogin behaviour pass; no automatic session deletion; no Auth.js package |
| R2 / S3-compatible adapter smoke test | Phase 3 | D3 (implementation check only) | Presigned upload and signed download work through the storage adapter |
| Private R2 buckets, signed GET and CORS check (P2) | Phase 3 (setup), Phase 6 (canvas/3D) | P2/D9 (implementation check only) | Separate public catalogue and private user buckets; public URL access to private objects denied; signed GET expires; owner-only checks pass; 2D canvas export is not tainted by cross-origin images |
| Seed and asset-upload scripts check | Phase 3 | D14 (implementation check only) | Seed data applied to dev Neon; asset-upload script validates manifests with Zod and uploads reviewed assets to the public catalogue R2 bucket (P2) |
| First T-shirt print-area UV island validation | Phase 4 | D8 (implementation validation; approved architecture) | Real T-shirt GLB + print test textures show correct orientation, flip, scale, seams and no unintended stretch; pass/fail recorded; failure triggers documented revision proposal |
| First T-shirt 3D test and budget calibration | Phase 4 | D5 (finalize provisional budgets) | Final triangle, texture, compression and print-resolution standards recorded in the PRD and asset spec |
| Export generation, private upload and metadata check | Phase 6 | D10 (implementation check only) | Browser-generated panel PNG/snapshot/PDF upload to private R2; `exports` rows recorded; signed download works; files not publicly reachable |
| Thumbnail snapshot and fallback check | Phase 6 | D11 (implementation check only) | 3D snapshot saved as project thumbnail; forced 3D failure falls back to panel preview without blocking save |
| Manual-save and unsaved-warning check | Phase 6 | D12 (implementation check only) | Save/reload round-trip identical; leaving with unsaved changes warns; no autosave code path exists |

> No fallback is adopted automatically: if a provisional validation fails, the documented fallback (e.g., Konva.js for D1) requires explicit approval before use. D4's custom-session fallback was explicitly approved by the founder (P3) and its outcome is recorded in v1.5; it is no longer provisional. Validation tasks do not silently change approved architecture; any failed check is documented and a revised approach is proposed for approval. 3D assets and exports are not production-certified and must not be described as such.

### Change Log

| Version | Date | Change | Author |
| --- | --- | --- | --- |
| 1.0 | 2026-12-19 | Initial comprehensive PRD created | Project founder with AI assistance |
| 1.1 | 2026-12-19 | Recorded the five former Pending Decisions as Approved (D2 Prisma; D3 Cloudflare R2 + Neon PostgreSQL + Vercel behind an S3-compatible abstraction) and Provisional (D1 Fabric.js; D4 Auth.js Credentials with database sessions; D5 medium 3D/print budgets pending Phase 4). Updated Sections 5.9, 6.12, 7.1, 7.3, 7.5–7.7, 8.1, 8.3, 8.5, 8.7, 9, 10.3, Phase 1–4 and 6, 13.6, R12, Table of Contents and Appendix B (status legend, Decision Register, validation tasks). No requirements removed. | Project founder with AI assistance |
| 1.2 | 2026-12-19 | Phase 1 Architecture Planning decisions recorded: D6 single modular Next.js app; D7 Zustand for `editor-core` with transient 3D state separate; D8 dedicated print-area UV islands (approved architecture, correctness validation pending in Phase 4 with real T-shirt GLB + print test textures); D9 private user uploads with short-lived signed GET URLs only; D10 browser-generated exports uploaded to private R2 with PostgreSQL metadata; D11 project thumbnails from 3D snapshots with panel-preview fallback; D12 manual Save with unsaved-changes warning and no autosave in MVP; D13 Zod as single validation library; D14 seed scripts + asset-upload script for catalogue (no admin UI in MVP). Documented separate secure registration flow (Auth.js Credentials does not provide registration). Added Sections 8.9 Data Flows, 8.10 Proposed Module Structure, 8.11 Approved Architecture vs Validation Tasks; updated Sections 3.1, 3.3, 3.13, 3.14, 4.2, 4.3, 5.9, 6.9–6.12, 7.1, 7.5, 7.7, 7.8, 8.1–8.8, 9 (exports entity), 10.3, Phases 1–4 and 6, 12.1–12.3, Appendix A, Appendix B (status legend, Decision Register D6–D14, Open Validation Tasks, Change Log), header metadata and Table of Contents. Verified Draco geometry compression spelling throughout. No requirements removed. | Project founder with AI assistance |
| 1.3 | 2026-12-19 | Recorded the approved Phase 2 UI/UX Specification as Section 16 (founder decisions Q1–Q6 in Section 16.1 and Appendix B): design direction, sitemap/navigation, screen-by-screen specifications, editor layout, Light/Dark-only theming with account-synced preference and device fallback, component inventory split into MVP-required/supporting/Post-MVP-Future, interaction flows, WCAG 2.2 AA accessibility target, authoritative responsive table (tablet 768–1023 px single-pane only; mobile view-first with Save only when unsaved changes exist), editable export filenames with saved/unsaved source metadata (`source_type` plus saved design configuration/version or `unsaved_state_id`), and scope tables. Updated Sections 13.7 (WCAG 2.2 AA while retaining existing requirements), 13.4 (responsive rules), 3.1–3.4, 3.14, 4.2, 8.2, 8.3, 8.5, 8.9.6, 8.10, 9.2 (`users.theme_preference`; `exports` source fields), 12.2, Phase 2 roadmap entry, header status/version and Table of Contents; added Phase 2 planning decisions Q1–Q6 to Appendix B and updated the Change Log. D1–D14 unchanged. No application code, components, prototypes or packages created. | Project founder with AI assistance |
| 1.4 | 2026-12-19 | Post-audit consistency corrections: (1) reclassified scope—SVG and optional letter spacing/text stroke are MVP-stretch only, simple shapes are required baseline MVP, email verification is deferred with no committed phase (removed from MVP-stretch and committed Future), and Post-MVP (roadmap Phases 7–9: pants categories, hoodies/shirts, outfit builder, saved design history/versions, small template gallery, GLB export candidate) is separated from unscheduled Future items; reconciled Sections 2.2, 3.1, 3.4, 3.8, 3.9, 5.3, 5.4, 8.7, 8.9.6, 12.1–12.2, 14, 16.5.8, 16.6.5, 16.8.3, 16.11 and Appendix B; (2) data model—saved designs use dedicated immutable `design_configurations` rows, saved exports reference the exact row/version, §9.3 relationship updated, and append-only timestamp exceptions documented (`design_configurations`, `exports`, `sessions`)—Sections 8.9.2, 8.9.5, 9, 9.1–9.3; (3) keyboard orbit made a consistent MVP requirement—Sections 6.3, 13.7, 16.6.4, 16.6.9, 16.10.1, 16.11.1; (4) touch targets clarified as ≥44×44 px effective hit areas on touch/mobile even where visual controls are 40 px—Sections 13.4, 13.7, 16.6.8, 16.7.4, 16.8.1, 16.10.1–16.10.2; (5) §5.5 touch support aligned with tablet/mobile requirements; updated header status, cross-references, §16.12 audit summary/status and this Change Log. D1–D14 unchanged; no application files modified. | Project founder with AI assistance |
| 1.5 | 2026-12-19 | Recorded the founder-approved Phase 3 Technical Plan decisions P1–P9 in Appendix B and throughout: P1 UUID primary keys and relationships; P2 separate public catalogue and private user R2 buckets; P3 custom database-backed sessions resolving provisional D4 (Auth.js evaluated/not used), 256-bit opaque token with only SHA-256 token_hash stored, unique indexed token_hash, fixed seven-day non-sliding expiry, revoked_at/updated_at, cookie controls, login/logout/password-change rotation and revocation, session-bound HMAC CSRF with key IDs/planned and emergency rotation/fail-closed verification, password-change transaction and forced re-login with the new password/no automatic retry when the new cookie is not delivered, Argon2id Vercel-runtime verification or bcrypt fallback, password hashing owned by P3; P4 approved non-auth dependencies with no Auth.js package; P5 normalised textures, no initial print_areas table, UUID relationships, existing append-only design_configurations/exports rules with unique project/version and source-type constraints, mutable sessions fields/indexes; P6 approved endpoint list, `{ data }` success envelope and cursor pagination; P7 Neon-backed rate limiter with internal technical table; P8 initial 10 MB/4096×4096 px upload caps, 5-minute presigned PUT and 10-minute signed GET TTLs, fixed seven-day session lifetime and configurable rate limits; P9 Git repository at workspace root, CI workflow and Vercel Root Directory source-code/. Recorded the future session-retention requirement (no automatic session deletion in Phases 3–6; Phase 10 pre-launch policy approval covering retention windows, purge mechanism, safe deletion criteria, metadata, backups/restores and monitoring; never delete active sessions; documentation only). Updated Sections 3.1, 3.3, 3.8, 3.14, 4.2, 7.1, 7.5, 7.7, 8.1–8.7, 8.9.1, 8.9.5–8.9.6, 8.10–8.11, 9–9.4, 10.3, 11 (Phases 1, 3, 6, 10), 12.1, 13.9, affected consistency wording and cross-references in Section 16 (including status/16.1/16.3/16.5.2/16.5.6/16.5.9/16.9.2–16.9.3/16.9.6/16.9.12/16.10.1/16.11.1/16.12.1–16.12.3), Appendix B (D4 outcome, P1–P9, validation tasks, notes) and this Change Log; D1–D14 otherwise preserved, Q1–Q6 and Phase 2 UI/UX decisions/scope unchanged. Documentation-only: no code, packages, secrets, schemas, migrations, APIs, components, Git, CI, cloud resources or Phase 3 implementation started. | Project founder with AI assistance |
