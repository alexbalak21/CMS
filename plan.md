# MiniCMS — Master Architecture, Feature Specifications & Implementation Plan

## 1. Executive Summary & Vision
**MiniCMS** is a hybrid visual/AI-assisted Content Management System designed for non-technical users and developers. It combines a browser-based **Block Builder** and **Page Builder** (powered by **Tailwind CSS**) with a structured **Database + Static Compilation Engine** and a **Dynamic Updatable Router**.

### Core Architectural Philosophy: "Edit in JSON, Publish to Static"
1. **Authoring Layer (Database + JSON Schema):** Blocks, pages, version snapshots, and routing tables live as structured relational/JSON records in a database. This guarantees strict version history, instant rollback, safe AI generation, and portable JSON import/export.
2. **Compilation & Delivery Layer (Static HTML/CSS/JS):** When a user clicks **Publish**, the server compiles the active page version into standalone, zero-overhead static files (`index.html`, scoped CSS, minimal JS) stored on disk or object storage.
3. **Routing Layer (Custom Updatable Router):** A lightweight server-side router maps human-friendly, nested URL paths (e.g., `/`, `/catalog`, `/category1/product1`, `/contact`) directly to compiled page artifacts without requiring server restarts or code deployments.

---

## 2. Storage Strategy: Database vs. Flat JSON Files

### Decision: Primary Database Storage + Portable JSON Import/Export
While flat JSON files work for single-user prototypes, they introduce file-locking race conditions, slow queries, and complex diffing when implementing **page versioning** and **dynamic routing**.

* **Source of Truth (Database — SQLite for single-node / PostgreSQL for scale):**
  * Handles atomic transactions, relational integrity between routes and pages, and immutable `page_versions` rows.
  * Native `JSONB` / `JSON` columns store block schemas, field definitions, and page block trees cleanly.
* **Portability & AI Interchange (JSON Flat Files):**
  * Any individual **Block**, **Page (with or without history)**, or **Full Site Backup** can be exported as a validated `.json` file and re-imported into any MiniCMS instance or generated directly by an LLM.

---

## 3. Canonical JSON Data Schemas

### 3.1 Block Schema (`block.schema.json`)
Every reusable block uses a **Hybrid JSON + HTML** structure. Editable elements are explicitly tagged with `data-field="<key>"` so non-technical users and AI agents can update content safely without breaking Tailwind grid layouts.

```json
{
  "schemaVersion": "1.0",
  "type": "block",
  "id": "blk_hero_saas_01",
  "name": "Modern SaaS Hero",
  "category": "Hero",
  "tags": ["hero", "landing", "cta"],
  "fields": [
    {
      "key": "headline",
      "label": "Main Headline",
      "type": "text",
      "default": "Build faster with MiniCMS"
    },
    {
      "key": "subheadline",
      "label": "Subtitle",
      "type": "textarea",
      "default": "Visual editing backed by clean static compilation."
    },
    {
      "key": "ctaLabel",
      "label": "Primary Button Text",
      "type": "text",
      "default": "Get Started"
    },
    {
      "key": "ctaUrl",
      "label": "Primary Button Link",
      "type": "url",
      "default": "/catalog"
    },
    {
      "key": "heroImage",
      "label": "Hero Image",
      "type": "image",
      "default": "https://placehold.co/800x500"
    }
  ],
  "template": {
    "html": "<section class=\"py-16 px-6 bg-slate-900 text-white\"><div class=\"max-w-6xl mx-auto grid md:grid-cols-2 gap-8 items-center\"><div><h1 data-field=\"headline\" class=\"text-4xl md:text-5xl font-bold mb-4\">Build faster with MiniCMS</h1><p data-field=\"subheadline\" class=\"text-slate-300 text-lg mb-6\">Visual editing backed by clean static compilation.</p><a data-field=\"ctaLabel\" data-field-href=\"ctaUrl\" href=\"/catalog\" class=\"inline-block bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3 rounded-lg\">Get Started</a></div><div><img data-field=\"heroImage\" src=\"https://placehold.co/800x500\" alt=\"Hero\" class=\"rounded-xl shadow-lg w-full\"></div></div></section>",
    "css": "",
    "js": ""
  },
  "updatedAt": "2026-12-18T09:00:00Z"
}
```

### 3.2 Page & Version Snapshot Schema (`page.schema.json`)
A page consists of metadata, SEO settings, and an ordered array of **Block Instances**. Each instance references a master `blockId` while storing its own localized `values` (and optional HTML overrides).

```json
{
  "schemaVersion": "1.0",
  "type": "page",
  "id": "pg_category1_product1",
  "title": "Product 1 — Category 1",
  "slug": "/category1/product1",
  "status": "published",
  "activeVersion": 3,
  "seo": {
    "metaTitle": "Product 1 | My Store",
    "metaDescription": "Detailed overview and specifications for Product 1.",
    "ogImage": "/media/product1-og.jpg"
  },
  "blocks": [
    {
      "instanceId": "inst_01",
      "blockId": "blk_hero_saas_01",
      "blockName": "Modern SaaS Hero",
      "values": {
        "headline": "Product 1 Enterprise Edition",
        "subheadline": "Engineered for reliability and speed.",
        "ctaLabel": "Request Quote",
        "ctaUrl": "/contact",
        "heroImage": "https://placehold.co/800x500?text=Product+1"
      },
      "customHtmlOverride": null,
      "customCss": ""
    }
  ]
}
```

---

## 4. Database Schema & Versioning Architecture

### 4.1 Relational Tables
1. **`blocks`**
   * `id` (TEXT PRIMARY KEY)
   * `name` (TEXT NOT NULL)
   * `category` (TEXT)
   * `fields_json` (TEXT/JSONB) — Editable field schema
   * `html_template` (TEXT NOT NULL)
   * `css_template` (TEXT)
   * `js_template` (TEXT)
   * `created_at`, `updated_at` (DATETIME)

2. **`pages`**
   * `id` (TEXT PRIMARY KEY)
   * `title` (TEXT NOT NULL)
   * `current_draft_version_id` (TEXT FK -> `page_versions.id`)
   * `published_version_id` (TEXT FK -> `page_versions.id`, nullable)
   * `created_at`, `updated_at` (DATETIME)

3. **`page_versions` (Immutable Version History)**
   * `id` (TEXT PRIMARY KEY)
   * `page_id` (TEXT FK -> `pages.id` ON DELETE CASCADE)
   * `version_number` (INTEGER NOT NULL — auto-incremented per page: v1, v2, v3...)
   * `label` (TEXT — e.g., *"Black Friday Hero Update"*, *"AI Generated Draft"*)
   * `seo_json` (TEXT/JSONB)
   * `blocks_snapshot_json` (TEXT/JSONB — complete frozen array of block instances at save time)
   * `compiled_artifact_path` (TEXT — e.g., `dist/pages/pg_123/v3/index.html`)
   * `created_by` (TEXT — `"user"` or `"ai-assistant"`)
   * `created_at` (DATETIME)

4. **`routes` (Custom Updatable Router Table)**
   * `id` (TEXT PRIMARY KEY)
   * `path` (TEXT UNIQUE NOT NULL — normalized, e.g., `/`, `/catalog`, `/category1`, `/category1/product1`, `/contact`)
   * `page_id` (TEXT FK -> `pages.id`, nullable if redirect)
   * `route_type` (ENUM: `'page'`, `'redirect_301'`, `'redirect_302'`)
   * `redirect_target` (TEXT, nullable)
   * `is_active` (BOOLEAN DEFAULT TRUE)
   * `updated_at` (DATETIME)

### 4.2 Versioning Workflow & Lifecycle
* **Auto-Save / Save Draft:** Creates or updates the working draft in `page_versions`.
* **Create Checkpoint (Commit Version):** Freezes the current `blocks_snapshot_json` as an immutable `page_version` row (`vN+1`).
* **Compare / Preview Historical Version:** Users can select any past version (`v1`, `v2`, etc.) in the Page Builder to preview it or click **"Restore as New Draft"** (which clones `v1` into `v4` without erasing history).
* **Publish:**
  1. Triggers the **Static Compiler** on the chosen `page_version`.
  2. Writes compiled `index.html`, `bundle.css`, and `bundle.js` to `dist/pages/<page_id>/v<N>/`.
  3. Updates `pages.published_version_id` atomically so live traffic never sees half-built files.

---

## 5. Static Compilation Pipeline (JSON -> HTML + CSS + JS)

When a page version is published, the compiler executes a 5-step deterministic build:

1. **Hydration:** Iterates through `blocks_snapshot_json`. For each instance, loads the HTML template and injects `values` into matching `data-field` and `data-field-*` attributes (with XSS sanitization on text fields).
2. **CSS Scoping & Extraction:**
   * Collects custom CSS per block and scopes selectors under a unique wrapper attribute (`[data-block-inst="inst_01"]`) so custom styles never leak across blocks.
   * Runs Tailwind CSS CLI (or LightningCSS) to tree-shake unused utility classes into a minified `page.css` file.
3. **JS Bundling & Isolation:** Concatenates block-level JavaScript wrapped in IIFEs (`(() => { ... })()`) scoped to the block's DOM root element.
4. **Document Assembly:** Injects SEO `<title>`, `<meta>` tags, OpenGraph tags, compiled `<link rel="stylesheet">`, hydrated `<main>` HTML, and `<script defer>` into a clean HTML5 shell.
5. **Atomic Swap:** Writes files to a temporary build folder and atomically swaps the active pointer in the router cache.

---

## 6. Custom Updatable Router Specifications

### 6.1 Supported Route Patterns
* **Root Route:** `/` -> Home Page
* **Top-Level Static Routes:** `/contact`, `/catalog`, `/about`
* **Hierarchical Nested Routes:** `/category1`, `/category1/product1`, `/category1/product2`
* **Future Dynamic Wildcards (Phase 3):** `/blog/:slug` or `/products/:category/:item`

### 6.2 Route Normalization & Validation Rules
* Must start with `/` (e.g., `category1` is auto-normalized to `/category1`).
* Trailing slashes are stripped except for root `/` (`/contact/` -> `/contact`).
* Lowercase alphanumeric characters, hyphens, and forward slashes only (`^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$`).
* Reserved system prefixes (`/admin`, `/api`, `/assets`, `/dist`) are blocked from user assignment.
* **Automatic 301 Redirects:** When a user updates a route path (e.g., changing `/category1/old-name` to `/category1/product1`), the router optionally auto-creates a `301` redirect record from the old path to preserve SEO rankings.

### 6.3 Request Resolution Flow
```text
Incoming HTTP GET Request (e.g., GET /category1/product1)
       │
       ▼
1. Normalize Path (/category1/product1)
       │
       ▼
2. Lookup in In-Memory Route Table (synced with DB `routes` table)
       ├── Not Found ──────────────────────────► Serve Custom 404 Page
       ├── route_type == 'redirect_301/302' ───► Return HTTP 301/302 Location Header
       └── route_type == 'page'
              │
              ▼
3. Resolve `pages.published_version_id` -> `compiled_artifact_path`
       ├── No Published Version ───────────────► Return 404 (or Draft Preview if Admin Auth)
       └── Valid Artifact Path ────────────────► Stream Static `index.html` with Cache-Control / ETag headers
```

### 6.4 Router Admin UI (`router-manager.html`)
A dedicated table interface allowing non-technical users to:
* View all active routes in a tree or flat list (`/`, `/catalog`, `/category1`, `/category1/product1`, `/contact`).
* Add a new route and assign it to any existing Page via dropdown.
* Edit an existing route path or reassign it to a different Page instantly (zero downtime).
* Toggle routes Active/Inactive (maintenance mode per URL) or configure 301/302 redirects.

---

## 7. AI-Assisted Generation Architecture

### 7.1 AI Block Generator (in Block Builder)
* **Input:** Natural language prompt (e.g., *"Create a pricing table with 3 tiers, highlight the Pro plan in blue, and make all prices and titles editable"*).
* **System Constraint:** Uses LLM Structured Outputs enforced against `block.schema.json`.
* **Output:** Valid JSON containing clean Tailwind HTML with `data-field` attributes and matching `fields` metadata, loaded immediately into the Block Builder preview.

### 7.2 AI Page Generator (in Page Builder)
* **Input:** User prompt (e.g., *"Build a product page for Product 1 under Category 1 with a hero, 3 feature cards, and a contact CTA"*) + catalog of available block schemas from the library.
* **Output:** A lightweight JSON array selecting `blockId`s and populated `values` dictionaries, creating a new `page_version` draft ready for visual tweaking.

### 7.3 AI Copy & Translation Assistant
* **Input:** Any existing `page.schema.json` + target instruction (e.g., *"Translate this entire page to French"* or *"Make the tone more professional"*).
* **Output:** Updated `values` object preserving all block IDs, layout classes, and URLs untouched.

---

## 8. JSON Import & Export Specifications

### 8.1 Export Modes
1. **Single Block Export (`<block-slug>.block.json`):** Exports `block.schema.json` for sharing between projects or version-controlling in Git.
2. **Single Page Export (`<page-slug>.page.json`):** Exports `page.schema.json` (with an option to bundle referenced master blocks so the file is 100% self-contained).
3. **Full Site Export (`site-backup-YYYY-MM-DD.json`):** Exports all `blocks`, `pages`, `page_versions`, and `routes` in one archive.

### 8.2 Import Validation & Conflict Resolution
When a user uploads a `.json` file:
1. **Schema Validation:** Verifies `schemaVersion`, required keys, and sanitizes HTML/JS payloads.
2. **ID Collision Handling:** Prompts the user if an `id` or route `path` already exists:
   * *Overwrite existing*
   * *Import as duplicate (generate new ID)*
   * *Skip*

---

## 9. Phased Implementation Roadmap

### Phase 1: Frontend JSON & AI-Ready Upgrade (Current MVP Evolution)
* [ ] Standardize `data-field` attributes across all starter Tailwind blocks.
* [ ] Add **Export JSON** and **Import JSON** buttons in `block-builder.html` and `page-builder.html`.
* [ ] Implement multi-page state and local version snapshots in `localStorage`.
* [ ] Add client-side **AI Prompt Modal** (BYOK — Bring Your Own API Key) to generate blocks and pages in JSON format.

### Phase 2: Backend API, Database & Custom Router
* [ ] Set up lightweight backend server (Node.js/Fastify or Python/FastAPI) with SQLite/PostgreSQL.
* [ ] Implement REST endpoints: `/api/blocks`, `/api/pages`, `/api/pages/:id/versions`, and `/api/routes`.
* [ ] Build the **Custom Updatable Router** middleware and `router-manager.html` UI to map `/`, `/catalog`, `/category1/product1`, and `/contact`.

### Phase 3: Static Compiler & Production Hardening
* [ ] Implement the server-side **Static Compilation Pipeline** (HTML hydration + Tailwind CSS CLI build + scoped JS).
* [ ] Add HTML sanitization (DOMPurify) and authentication/role permissions (Admin vs. Content Editor).
* [ ] Add media library upload handling (local disk or S3-compatible object storage).
