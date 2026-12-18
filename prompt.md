# Master AI Software Engineering Prompt — Build **MiniCMS** (Node.js + MySQL + Tailwind CSS)

> **System Directive for the AI Coding Assistant:**  
> You are acting as a Principal Full-Stack Software Architect and Senior Node.js / MySQL Engineer. Your task is to design and implement **MiniCMS**, a complete, production-grade Content Management System with visual/code block authoring, multi-block page assembly, immutable page versioning, JSON import/export, AI-assisted content & layout generation, a static HTML/CSS/JS compilation engine, and a custom dynamic runtime router.
>
> **Mandatory Execution Rules:**
> 1. **Zero Placeholders:** Every file, SQL statement, Zod schema, service method, API endpoint, HTML template, and frontend JavaScript controller must be 100% implemented. Never write `// TODO`, `// implement later`, or stubbed functions.
> 2. **Strict Architectural Alignment:** Follow the exact directory structure, MySQL 8.0+ DDL, JSON interchange schemas, static build pipeline, and routing specifications defined in this prompt.
> 3. **Security & Data Integrity First:** Use parameterized MySQL queries (`mysql2/promise`), transactions for multi-table writes (versioning/publishing/routing), XSS sanitization (`isomorphic-dompurify`), and strict path normalization to block directory traversal or reserved-route collisions.

---

## 1. Executive Vision & Core Lifecycle

**MiniCMS** eliminates the trade-off between no-code visual editing, structured headless content, and high-speed static hosting.

### Core Lifecycle Pipeline
```text
┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐
│  1. AUTHORING LAYER     │     │  2. VERSIONING LAYER    │     │  3. COMPILATION LAYER   │     │  4. ROUTING LAYER       │
│  - Block Builder UI     │────▶│  - MySQL 8.0 Storage    │────▶│  - Hydrate data-field   │────▶│  - In-Memory Route Map  │
│  - Page Builder UI      │     │  - Immutable Snapshots  │     │  - Scope CSS & JS       │     │  - /, /catalog, /cat1/p1│
│  - AI Block/Page Gen    │     │  - v1, v2, v3 History   │     │  - Tailwind CSS Build   │     │  - 301/302 Redirects    │
│  - JSON Import/Export   │     │  - Non-Destructive Roll │     │  - Atomic dist/ Write   │     │  - <15ms Static Serve   │
└─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘
```

---

## 2. Technology Stack & Exact Dependencies

* **Runtime:** Node.js v20+ LTS (ESM `"type": "module"` or CommonJS—use consistent ESM `import/export` across the entire project)
* **HTTP Server:** `fastify` v4+ with `@fastify/static`, `@fastify/cors`, `@fastify/multipart`
* **Database:** MySQL 8.0+ with `mysql2` (`mysql2/promise` connection pool)
* **DOM Hydration & Sanitization:** `cheerio` (server-side `data-field` injection) + `isomorphic-dompurify` (XSS prevention)
* **Static CSS Pipeline:** `tailwindcss` + `postcss` + `autoprefixer` + `cssnano` (compiles only the Tailwind utility classes used in each published page into a minified, content-hashed CSS file)
* **Validation:** `zod` (validates REST payloads, uploaded `.block.json` / `.page.json` files, and AI structured outputs)
* **AI Provider Abstraction:** Supports OpenAI (`openai`) or Google Gemini (`@google/genai`) configured via `.env`, enforcing JSON Schema Structured Outputs
* **Admin Frontend:** Semantic HTML5, Vanilla ES6+ JavaScript, Tailwind CSS, Bootstrap Icons (CDN), SortableJS (CDN)

---

## 3. Complete Repository & File Structure

```text
minicms/
├── .env.example                      # DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, PORT, ADMIN_API_KEY, AI_PROVIDER, AI_API_KEY, AI_MODEL
├── package.json                      # Dependencies & scripts ("start", "dev", "db:init", "db:seed")
├── README.md                         # Complete installation, MySQL setup, and usage guide
├── database/
│   ├── schema.sql                    # MySQL 8.0 DDL (tables, foreign keys, indexes, constraints)
│   └── seed.js                       # Seeds 3 starter blocks, 5 pages, published versions, and routes (/, /catalog, /category1, /category1/product1, /contact)
├── src/
│   ├── server.js                     # Bootstraps Fastify, verifies MySQL pool, warms route cache, compiles seeded pages, starts server
│   ├── config/
│   │   ├── env.js                    # Zod-validated environment configuration loader
│   │   └── db.js                     # MySQL connection pool + transaction helper `withTransaction(callback)`
│   ├── middleware/
│   │   └── auth.js                   # Protects /api/* write routes and /admin/* when ADMIN_API_KEY is configured
│   ├── schemas/
│   │   ├── block.schema.js           # Zod schema for Block creation, update, .block.json import/export, and AI output
│   │   ├── page.schema.js            # Zod schema for Page creation, drafts, versions, .page.json import/export, and AI output
│   │   └── route.schema.js           # Zod schema for custom routes, normalization, and 301/302 redirects
│   ├── services/
│   │   ├── block.service.js          # Block CRUD, auto-extraction of data-field attributes, JSON export/import with conflict resolution
│   │   ├── page.service.js           # Page CRUD, draft updates, immutable version commits, rollback, JSON export/import
│   │   ├── compiler.service.js       # Field hydration, XSS sanitization, block CSS/JS scoping, Tailwind build, atomic dist/ write
│   │   ├── router.service.js         # In-memory Map route cache, path normalizer, hierarchical matching, auto-301 redirect generator
│   │   └── ai.service.js             # AI Block Generator, AI Page Assembler, AI Copy Rewriter/Translator
│   ├── routes/
│   │   ├── api.blocks.js             # /api/blocks endpoints (CRUD + /export + /import)
│   │   ├── api.pages.js              # /api/pages endpoints (CRUD + /draft + /versions + /rollback + /publish + /export + /import)
│   │   ├── api.routes.js             # /api/routes endpoints (CRUD + /reload-cache)
│   │   ├── api.ai.js                 # /api/ai endpoints (/generate-block, /generate-page, /transform-copy)
│   │   └── public.router.js          # Catch-all GET /* handler resolving public URLs -> compiled static HTML or 301/302 redirects
│   └── utils/
│       ├── slugify.js                # Deterministic URL and filename slug generator
│       └── hash.js                   # SHA-256 content hasher for cache-busted bundle.<hash>.css / .js
├── public/
│   ├── admin/
│   │   ├── block-builder.html        # Horizontal split Block Builder (Responsive Preview + Visual Drag&Drop / Code Mode + AI Modal)
│   │   ├── page-builder.html         # Vertical 50/50 Page Builder (Library, Sortable Stack, Field Inspector, Version History, Publish)
│   │   ├── router-manager.html       # Route Manager UI (Manage /, /catalog, /category1/product1, /contact, redirects & status)
│   │   ├── css/
│   │   │   └── admin.css             # Admin layout styling isolated from Tailwind block previews
│   │   └── js/
│   │       ├── api-client.js         # Unified fetch wrapper with error toasts & auth header support
│   │       ├── block-builder.js      # Visual canvas, inspector, two-way HTML/CSS/JS sync, JSON import/export, AI generator
│   │       ├── page-builder.js       # Page selector, SortableJS stack, data-field modal, version timeline, JSON import/export, Publish
│   │       └── router-manager.js     # Hierarchical route table, live path validator, page assignment, 301 auto-redirect toggle
│   ├── assets/
│   │   └── 404.html                  # Clean Tailwind-styled 404 Not Found page
│   └── dist/                         # Compiled static site artifacts (generated automatically on Publish)
│       └── pages/
│           └── <page_id>/
│               └── v<version_number>/
│                   ├── index.html
│                   ├── bundle.<hash>.css
│                   └── bundle.<hash>.js
```

---

## 4. Detailed Implementation Plan (6 Milestones)

### Milestone 1: Database Layer & Core Configuration (`database/schema.sql`, `src/config/*`)
* Implement MySQL 8.0 DDL with `utf8mb4_unicode_ci` collation and `InnoDB` storage engine.
* Implement `withTransaction(async (conn) => { ... })` in `src/config/db.js` to ensure atomic commits when creating versions, publishing pages, or updating routes with 301 redirects.

### Milestone 2: Block Management & Field Auto-Discovery (`block.service.js`, `api.blocks.js`)
* Every master block stores `fields_json` (array of `{ key, label, type, default }`), `html_template`, `css_template`, and `js_template`.
* **Automatic Field Extraction:** When a user saves raw HTML in Code Mode (e.g., `<h1 data-field="heroTitle">Hello</h1>`), the backend parses the HTML with `cheerio` and automatically syncs `fields_json` so every `data-field`, `data-field-href`, and `data-field-src` attribute has a corresponding field definition.
* **JSON Export/Import:** Support downloading `<slug>.block.json` and uploading `.block.json` with conflict resolution (`overwrite`, `duplicate`, `skip`).

### Milestone 3: Page Assembly & Immutable Versioning (`page.service.js`, `api.pages.js`)
* Each page has a mutable working draft (`current_draft_version_id`) and an unlimited history of immutable `page_versions` (`v1`, `v2`, `v3`, ...).
* **Instance Isolation:** Editing `values` on a block inside a page updates only `blocks_snapshot_json` for that page version—never mutating the master template in `blocks`.
* **Non-Destructive Rollback:** Rolling back to `v1` while on `v4` clones `v1`'s `blocks_snapshot_json` and `seo_json` into a brand-new version `v5`, keeping `v1`–`v4` intact in the audit log.
* **Self-Contained Page JSON Export/Import:** Exporting with `?bundleBlocks=true` embeds full definitions of all referenced master blocks inside `bundledBlocks[]` so the `.page.json` file can be imported into any clean MiniCMS server.

### Milestone 4: Static Compilation Engine (`compiler.service.js`)
* When `POST /api/pages/:id/publish` is triggered:
  1. Hydrates every block instance in `blocks_snapshot_json` using `cheerio`.
  2. Sanitizes all injected text/HTML via `isomorphic-dompurify` and blocks `javascript:` URLs in `href`/`src` attributes.
  3. Wraps each block in `<div data-cms-block="<instanceId>">...</div>` and scopes custom CSS rules under `[data-cms-block="<instanceId>"]` so CSS classes never collide across blocks.
  4. Compiles a tree-shaken, minified Tailwind CSS file (`bundle.<hash>.css`) containing **only** the utility classes present in the hydrated HTML.
  5. Wraps block JavaScript in scoped IIFEs (`(function(root) { ... })(document.querySelector('[data-cms-block="..."]'))`) and writes `bundle.<hash>.js`.
  6. Writes `index.html` atomically (via temporary directory + rename) into `public/dist/pages/<pageId>/v<versionNumber>/`.

### Milestone 5: Custom Updatable Runtime Router (`router.service.js`, `public.router.js`, `api.routes.js`)
* Loads active rows from `routes` into an in-memory `Map<string, CachedRoute>` at startup and refreshes immediately whenever routes are modified or pages are published.
* Supports arbitrary nested paths (`/`, `/catalog`, `/category1`, `/category1/product1`, `/contact`), HTTP `301`/`302` redirects, active/inactive toggles, and automatic `301` redirect creation when a live URL path is renamed.
* Resolves public `GET /*` requests directly to compiled `index.html` files in `< 15ms` without executing MySQL queries on visitor traffic.

### Milestone 6: AI Co-Authoring & Full Admin Frontend (`ai.service.js`, `public/admin/*`)
* Implement `/api/ai/generate-block`, `/api/ai/generate-page`, and `/api/ai/transform-copy` using Structured JSON Outputs.
* Build all three polished Tailwind admin interfaces (`block-builder.html`, `page-builder.html`, `router-manager.html`) with shared navigation, JSON import/export modals, version history drawer, and AI assistant dialogs.

---

## 5. Complete MySQL 8.0 DDL (`database/schema.sql`)

```sql
CREATE DATABASE IF NOT EXISTS minicms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE minicms;

-- 1. Master Reusable Blocks
CREATE TABLE IF NOT EXISTS blocks (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'General',
    tags_json JSON NOT NULL,
    fields_json JSON NOT NULL,
    html_template MEDIUMTEXT NOT NULL,
    css_template MEDIUMTEXT NULL,
    js_template MEDIUMTEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_blocks_category (category)
) ENGINE=InnoDB;

-- 2. Pages Metadata
CREATE TABLE IF NOT EXISTS pages (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    current_draft_version_id VARCHAR(64) NULL,
    published_version_id VARCHAR(64) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Immutable Page Version Snapshots
CREATE TABLE IF NOT EXISTS page_versions (
    id VARCHAR(64) PRIMARY KEY,
    page_id VARCHAR(64) NOT NULL,
    version_number INT NOT NULL,
    label VARCHAR(200) NOT NULL DEFAULT 'Initial Draft',
    seo_json JSON NOT NULL,
    blocks_snapshot_json JSON NOT NULL,
    compiled_artifact_path VARCHAR(255) NULL,
    created_by ENUM('user', 'ai', 'import', 'rollback') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_page_version_num (page_id, version_number),
    CONSTRAINT fk_pv_page FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
) ENGINE=InnoDB;

ALTER TABLE pages
    ADD CONSTRAINT fk_pages_draft_ver FOREIGN KEY (current_draft_version_id) REFERENCES page_versions(id) ON DELETE SET NULL,
    ADD CONSTRAINT fk_pages_pub_ver FOREIGN KEY (published_version_id) REFERENCES page_versions(id) ON DELETE SET NULL;

-- 4. Custom Updatable Router Table
CREATE TABLE IF NOT EXISTS routes (
    id VARCHAR(64) PRIMARY KEY,
    path VARCHAR(255) NOT NULL UNIQUE,
    page_id VARCHAR(64) NULL,
    route_type ENUM('page', 'redirect_301', 'redirect_302') NOT NULL DEFAULT 'page',
    redirect_target VARCHAR(255) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_routes_lookup (is_active, path),
    CONSTRAINT fk_routes_page FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE SET NULL
) ENGINE=InnoDB;
```

---

## 6. Canonical JSON Data Contracts & Concrete Examples

### 6.1 Block Export/Import Schema (`*.block.json`)
Editable HTML elements inside `template.html` bind to `fields[]` using three explicit attributes:
* `data-field="<key>"` ➔ Replaces inner text/HTML content.
* `data-field-href="<key>"` ➔ Replaces `<a href="...">`.
* `data-field-src="<key>"` ➔ Replaces `<img src="...">`.

```json
{
  "schemaVersion": "1.0",
  "type": "block",
  "id": "blk_product_hero_01",
  "name": "Product Showcase Hero",
  "category": "Hero",
  "tags": ["product", "hero", "ecommerce"],
  "fields": [
    { "key": "badgeText", "label": "Category Badge", "type": "text", "default": "Category 1" },
    { "key": "productTitle", "label": "Product Name", "type": "text", "default": "Product 1 Pro" },
    { "key": "description", "label": "Summary", "type": "textarea", "default": "High-performance hardware built for modern teams." },
    { "key": "priceLabel", "label": "Price Display", "type": "text", "default": "$299 / unit" },
    { "key": "ctaLabel", "label": "CTA Button Label", "type": "text", "default": "Request a Quote" },
    { "key": "ctaHref", "label": "CTA Destination URL", "type": "url", "default": "/contact" },
    { "key": "productImage", "label": "Product Photo URL", "type": "image", "default": "https://placehold.co/800x600/0f172a/white?text=Product+1" }
  ],
  "template": {
    "html": "<section class=\"py-16 px-6 bg-slate-50 border-b border-slate-200\"><div class=\"max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center\"><div><span data-field=\"badgeText\" class=\"inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider bg-blue-100 text-blue-700 rounded-full mb-4\">Category 1</span><h1 data-field=\"productTitle\" class=\"text-4xl font-extrabold text-slate-900 mb-4\">Product 1 Pro</h1><p data-field=\"description\" class=\"text-lg text-slate-600 mb-6\">High-performance hardware built for modern teams.</p><div class=\"flex items-center gap-6\"><span data-field=\"priceLabel\" class=\"text-2xl font-bold text-slate-900\">$299 / unit</span><a data-field=\"ctaLabel\" data-field-href=\"ctaHref\" href=\"/contact\" class=\"bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg transition\">Request a Quote</a></div></div><div><img data-field-src=\"productImage\" src=\"https://placehold.co/800x600/0f172a/white?text=Product+1\" alt=\"Product\" class=\"rounded-2xl shadow-xl w-full object-cover\"></div></div></section>",
    "css": "",
    "js": ""
  }
}
```

### 6.2 Page Export/Import Schema (`*.page.json`)
```json
{
  "schemaVersion": "1.0",
  "type": "page",
  "id": "pg_category1_product1",
  "title": "Product 1 — Category 1",
  "suggestedRoute": "/category1/product1",
  "seo": {
    "metaTitle": "Product 1 | Category 1 Catalog",
    "metaDescription": "Technical specifications, pricing, and ordering details for Product 1.",
    "ogImage": "https://placehold.co/1200x630"
  },
  "blocks": [
    {
      "instanceId": "inst_hero_901",
      "blockId": "blk_product_hero_01",
      "blockName": "Product Showcase Hero",
      "values": {
        "badgeText": "Category 1 • Industrial Series",
        "productTitle": "Product 1 Ultra",
        "description": "Precision-engineered controller with zero-latency telemetry.",
        "priceLabel": "$449",
        "ctaLabel": "Contact Our Engineers",
        "ctaHref": "/contact",
        "productImage": "https://placehold.co/800x600/1e293b/white?text=Product+1+Ultra"
      },
      "customCss": "",
      "customJs": ""
    }
  ],
  "bundledBlocks": []
}
```

---

## 7. Complete REST API Specification

| Method | Endpoint | Purpose & Behavior |
| :--- | :--- | :--- |
| `GET` | `/api/blocks` | List all blocks (`?category=&search=`). |
| `POST` | `/api/blocks` | Create new master block; auto-extracts `fields_json` from `data-field*` tags if not provided. |
| `PUT` | `/api/blocks/:id` | Update master block HTML/CSS/JS and fields. |
| `DELETE` | `/api/blocks/:id` | Delete master block. |
| `GET` | `/api/blocks/:id/export` | Download `<slug>.block.json` file. |
| `POST` | `/api/blocks/import` | Import `.block.json` (`?strategy=overwrite|duplicate|skip`). |
| `GET` | `/api/pages` | List all pages with draft/published version numbers and mapped routes. |
| `POST` | `/api/pages` | Create page + initial `v1` draft in `page_versions`. |
| `GET` | `/api/pages/:id` | Get page details, current draft snapshot, and full `versions[]` history. |
| `PUT` | `/api/pages/:id/draft` | Save edits to `current_draft_version_id` (`blocks_snapshot_json`, `seo_json`). |
| `POST` | `/api/pages/:id/versions` | Commit immutable version snapshot (`vN + 1`) with commit `label`. |
| `POST` | `/api/pages/:id/versions/:vid/rollback` | Clone historical version `vid` into new version `vN + 1` as active draft. |
| `POST` | `/api/pages/:id/publish` | Compile version into `public/dist/pages/<id>/v<N>/`, update `published_version_id`, reload route cache. |
| `GET` | `/api/pages/:id/export` | Download `<slug>.page.json` (`?bundleBlocks=true` embeds master blocks). |
| `POST` | `/api/pages/import` | Import `.page.json`, optionally upsert `bundledBlocks`, create page + `v1`, optionally bind `suggestedRoute`. |
| `GET` | `/api/routes` | List all routes sorted by path hierarchy. |
| `POST` | `/api/routes` | Create route mapping normalized `path` -> `page_id` or `redirect_301/302`. |
| `PUT` | `/api/routes/:id` | Update path, target page, or `is_active`; if `createRedirect=true` on path rename, inserts `301` redirect for old path. |
| `DELETE` | `/api/routes/:id` | Remove route and update in-memory route map. |
| `POST` | `/api/ai/generate-block` | Generate valid `block.schema.json` from natural language prompt. |
| `POST` | `/api/ai/generate-page` | Select blocks from MySQL library and populate `values` from natural language prompt. |
| `POST` | `/api/ai/transform-copy` | Translate or rewrite all `values` in an existing page draft without touching HTML structure. |

---

## 8. End-to-End Acceptance & Edge-Case Scenarios

Your implementation must cleanly handle all **10 scenarios** below:

1. **Seeded Out-of-the-Box Site (`npm run db:seed`):**
   * Pre-populates 3 starter blocks (*Hero Banner*, *3-Column Feature Grid*, *Contact & CTA Section*) and 5 published pages mapped to:
     * `/` ➔ Home Page
     * `/catalog` ➔ Catalog Overview Page
     * `/category1` ➔ Category 1 Landing Page
     * `/category1/product1` ➔ Product 1 Detail Page
     * `/contact` ➔ Contact Us Page
   * Visiting `http://localhost:3000/category1/product1` immediately serves the compiled static HTML page.
2. **Visual + Code Two-Way Sync & `data-field` Binding:**
   * Creating a block in `/admin/block-builder.html` via drag-and-drop or raw Tailwind HTML automatically detects `data-field` tags and exposes editable inputs when added to a page.
3. **Instance Isolation Across Multiple Pages:**
   * Adding *Hero Banner* to both `/category1` and `/category1/product1` with different headlines and images compiles distinct static pages while keeping the master block template untouched.
4. **Immutable Page Versioning & Non-Destructive Rollback:**
   * Committing `v1`, committing `v2`, publishing `v2`, and rolling back to `v1` creates `v3` as the new working draft while keeping `v2` live until `v3` is published.
5. **Zero-Downtime Route Reassignment:**
   * In `/admin/router-manager.html`, reassigning `/catalog` from Page A to Page B takes effect on the very next `GET /catalog` request without restarting Node.js.
6. **Automatic `301` SEO Redirects on URL Rename:**
   * Renaming `/category1/product1` to `/category1/product-alpha` with *"Create 301 Redirect"* enabled causes `GET /category1/product1` to return `HTTP 301` -> `/category1/product-alpha`, while `GET /category1/product-alpha` returns `HTTP 200`.
7. **Deactivating a Route:**
   * Toggling `is_active = false` on `/category1/product1` immediately serves `public/assets/404.html` with `HTTP 404` without deleting the page or its versions.
8. **Self-Contained JSON Export & Cross-Server Import:**
   * Exporting `/category1/product1` via `GET /api/pages/:id/export?bundleBlocks=true`, wiping the database, and importing the `.page.json` file restores both the master blocks and the page cleanly.
9. **AI Page Generation & Translation:**
   * Calling `POST /api/ai/generate-page` with `"Build a catalog page showcasing 3 industrial sensors"` generates a draft page using existing library blocks with tailored copy; calling `POST /api/ai/transform-copy` with `"Translate to French"` creates a French version snapshot.
10. **Security & Path Guardrails:**
    * Rejects route creation for reserved paths (`/admin`, `/api`, `/dist`, `/assets`) or malformed traversal strings (`/../secret`) with `HTTP 400`.
    * Strips `<script>` tags and `onerror=` attributes from `data-field` values during static compilation via DOMPurify.
