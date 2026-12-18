# Master AI Software Engineering Prompt — Build **MiniCMS** (Python / Flask + MySQL + Tailwind CSS)

> **System Directive for the AI Coding Assistant:**  
> You are acting as a Principal Full-Stack Software Architect and Senior Python / Flask / MySQL Engineer. Your task is to design and implement **MiniCMS**, a complete, production-grade Content Management System featuring visual/code block authoring, multi-block page assembly, immutable page versioning, JSON import/export, AI-assisted content & layout generation, a static HTML/CSS/JS compilation engine, and a custom dynamic runtime router.
>
> **Mandatory Execution Rules:**
> 1. **Zero Placeholders:** Every Python module, SQLAlchemy model / SQL DDL, Pydantic schema, service function, Flask Blueprint route, HTML template, and frontend JavaScript controller must be 100% implemented. Never write `# TODO`, `pass`, or stubbed functions.
> 2. **Strict Architectural Alignment:** Follow the exact directory structure, MySQL 8.0+ DDL, JSON interchange schemas, static build pipeline, and routing specifications defined in this prompt.
> 3. **Security & Data Integrity First:** Use parameterized queries via SQLAlchemy 2.0 / `PyMySQL`, atomic database transactions (`with db.session.begin():`) for multi-table writes (versioning/publishing/routing), XSS sanitization (`bleach` or `nh3`), and strict path normalization to block directory traversal or reserved-route collisions.

---

## 1. Executive Vision & Core Lifecycle

**MiniCMS** eliminates the trade-off between no-code visual editing, structured headless content, and high-speed static hosting.

### Core Lifecycle Pipeline
```text
┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐
│  1. AUTHORING LAYER     │     │  2. VERSIONING LAYER    │     │  3. COMPILATION LAYER   │     │  4. ROUTING LAYER       │
│  - Block Builder UI     │────▶│  - MySQL 8.0 Storage    │────▶│  - Hydrate data-field   │────▶│  - Thread-Safe Route Map│
│  - Page Builder UI      │     │  - Immutable Snapshots  │     │  - Scope CSS & JS       │     │  - /, /catalog, /cat1/p1│
│  - AI Block/Page Gen    │     │  - v1, v2, v3 History   │     │  - Tailwind CSS Build   │     │  - 301/302 Redirects    │
│  - JSON Import/Export   │     │  - Non-Destructive Roll │     │  - Atomic dist/ Write   │     │  - <15ms Static Serve   │
└─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘     └─────────────────────────┘
```

---

## 2. Technology Stack & Exact Dependencies (`requirements.txt`)

* **Runtime:** Python 3.11+
* **Web Framework:** `Flask>=3.0.0`, `Flask-CORS>=4.0.0`, `gunicorn>=21.2.0`
* **Database & ORM:** MySQL 8.0+ with `SQLAlchemy>=2.0.25`, `PyMySQL>=1.1.0`, `cryptography>=42.0.0`
* **DOM Hydration & XSS Sanitization:** `beautifulsoup4>=4.12.3`, `lxml>=5.1.0`, `nh3>=0.2.15` (fast Rust-backed HTML sanitizer)
* **CSS Compilation:** `pytailwindcss>=0.2.0` (wraps the standalone Tailwind CSS CLI binary with zero Node.js dependency required on the server!) + `rcssmin>=1.1.1` + `rjsmin>=1.2.1`
* **Schema Validation:** `pydantic>=2.6.0` (strict runtime validation of REST payloads, uploaded `.block.json` / `.page.json` files, and AI Structured Outputs)
* **AI Provider Abstraction:** `openai>=1.14.0` and/or `google-genai>=0.3.0` configured via `.env` (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`) with Pydantic JSON Schema enforcement
* **Admin Frontend:** Semantic HTML5, Vanilla ES6+ JavaScript, Tailwind CSS, Bootstrap Icons (CDN), SortableJS (CDN)

---

## 3. Complete Repository & File Structure

```text
minicms/
├── .env.example                      # DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, FLASK_ENV, SECRET_KEY, ADMIN_API_KEY, AI_PROVIDER, AI_API_KEY, AI_MODEL
├── requirements.txt                  # Exact Python dependencies
├── run.py                            # Application entry point (initializes app, warms router cache, runs server)
├── README.md                         # Setup, MySQL initialization, and usage documentation
├── database/
│   ├── schema.sql                    # Complete MySQL 8.0 DDL (tables, foreign keys, indexes, constraints)
│   └── seed.py                       # CLI script seeding 3 starter blocks, 5 pages, published versions, and routes (/, /catalog, /category1, /category1/product1, /contact)
├── app/
│   ├── __init__.py                   # Flask Application Factory `create_app()`
│   ├── config.py                     # Environment configuration & SQLAlchemy URI builder
│   ├── extensions.py                 # SQLAlchemy `db` instance & thread-safe router cache lock
│   ├── models.py                     # SQLAlchemy 2.0 ORM models: Block, Page, PageVersion, Route
│   ├── middleware/
│   │   └── auth.py                   # `@require_admin_auth` decorator protecting /api/* mutations & /admin/*
│   ├── schemas/
│   │   ├── block_schema.py           # Pydantic v2 models for Block CRUD, .block.json import/export, & AI output
│   │   ├── page_schema.py            # Pydantic v2 models for Page, Draft, Version, .page.json import/export, & AI output
│   │   └── route_schema.py           # Pydantic v2 models for Route normalization, validation, & 301/302 redirects
│   ├── services/
│   │   ├── block_service.py          # Block CRUD, BeautifulSoup auto-discovery of data-field tags, JSON export/import
│   │   ├── page_service.py           # Page CRUD, draft updates, immutable version commits, rollback, JSON export/import
│   │   ├── compiler_service.py       # Field hydration, nh3 XSS sanitization, CSS/JS scoping, pytailwindcss build, atomic dist/ write
│   │   ├── router_service.py         # Thread-safe dict route cache, path normalizer, hierarchical resolver, auto-301 redirect logic
│   │   └── ai_service.py             # AI Block Generator, AI Page Assembler, AI Copy Rewriter/Translator
│   ├── blueprints/
│   │   ├── api_blocks.py             # Blueprint `/api/blocks` (CRUD + /export + /import)
│   │   ├── api_pages.py              # Blueprint `/api/pages` (CRUD + /draft + /versions + /rollback + /publish + /export + /import)
│   │   ├── api_routes.py             # Blueprint `/api/routes` (CRUD + /reload-cache)
│   │   ├── api_ai.py                 # Blueprint `/api/ai` (/generate-block, /generate-page, /transform-copy)
│   │   ├── admin_views.py            # Blueprint `/admin` serving block-builder.html, page-builder.html, router-manager.html
│   │   └── public_router.py          # Catch-all `GET /` & `GET /<path:subpath>` resolving live routes -> compiled static HTML or 301/302
│   └── utils/
│       ├── slugify.py                # Deterministic URL & filename slug generator
│       └── hashing.py                # SHA-256 content hasher for cache-busted bundle.<hash>.css / .js
├── static/
│   ├── admin/
│   │   ├── block-builder.html        # Horizontal split Block Builder (Responsive Preview + Visual Drag&Drop / Code Mode + AI Modal)
│   │   ├── page-builder.html         # Vertical 50/50 Page Builder (Library, Sortable Stack, Field Inspector, Version History, Publish)
│   │   ├── router-manager.html       # Route Manager UI (Manage /, /catalog, /category1/product1, /contact, redirects & status)
│   │   ├── css/
│   │   │   └── admin.css             # Scoped admin split-screen & editor UI styles
│   │   └── js/
│   │       ├── api-client.js         # Unified fetch wrapper with error toasts & X-Admin-Key header support
│   │       ├── block-builder.js      # Visual canvas, inspector, two-way HTML/CSS/JS sync, JSON import/export, AI generator
│   │       ├── page-builder.js       # Page selector, SortableJS stack, data-field modal, version timeline, JSON import/export, Publish
│   │       └── router-manager.js     # Hierarchical route table, live path validator, page assignment, 301 auto-redirect toggle
│   ├── assets/
│   │   └── 404.html                  # Clean Tailwind-styled 404 Not Found page
│   └── dist/                         # Compiled static page artifacts (gitignored, generated automatically on Publish)
│       └── pages/
│           └── <page_id>/
│               └── v<version_number>/
│                   ├── index.html
│                   ├── bundle.<hash>.css
│                   └── bundle.<hash>.js
```

---

## 4. Detailed Implementation Plan (6 Milestones)

### Milestone 1: MySQL 8.0 Database & SQLAlchemy Models (`database/schema.sql`, `app/models.py`)
* Create the MySQL 8.0 DDL with `utf8mb4_unicode_ci` collation and `InnoDB` engine.
* Implement SQLAlchemy 2.0 ORM models (`Block`, `Page`, `PageVersion`, `Route`) with `use_alter=True` on `Page.current_draft_version_id` and `Page.published_version_id` to cleanly handle bidirectional foreign keys with `page_versions`.

### Milestone 2: Block Management & Field Auto-Discovery (`app/services/block_service.py`)
* Every master block stores `fields_json` (list of `{ key, label, type, default }`), `html_template`, `css_template`, and `js_template`.
* **Automatic Field Extraction:** When saving raw HTML in Code Mode (e.g., `<h1 data-field="heroTitle">Hello</h1>`), parse the HTML using `BeautifulSoup(html, "lxml")` and automatically extract/sync `fields_json` for every `data-field`, `data-field-href`, and `data-field-src` attribute.
* **JSON Export/Import:** Support downloading `<slug>.block.json` via Flask `Response` with `Content-Disposition: attachment` and importing `.block.json` validated via Pydantic with conflict strategies (`overwrite`, `duplicate`, `skip`).

### Milestone 3: Page Assembly & Immutable Versioning (`app/services/page_service.py`)
* Each page maintains a mutable working draft (`current_draft_version_id`) and an immutable append-only history of `page_versions` (`v1`, `v2`, `v3`, ...).
* **Instance Isolation:** Editing `values` on a block instance inside a page updates only `blocks_snapshot_json` for that page version—never mutating the master template in `blocks`.
* **Non-Destructive Rollback:** Rolling back to `v1` while on `v4` clones `v1`'s `blocks_snapshot_json` and `seo_json` into a brand-new version `v5`, preserving `v1`–`v4` in the audit trail.
* **Self-Contained Page JSON Export/Import:** Exporting with `?bundleBlocks=true` embeds full definitions of all referenced master blocks inside `bundledBlocks[]` so the `.page.json` file can be imported into any clean MiniCMS instance.

### Milestone 4: Static Compilation Engine (`app/services/compiler_service.py`)
* When `POST /api/pages/<page_id>/publish` is called:
  1. Hydrate every block instance in `blocks_snapshot_json` using `BeautifulSoup`.
  2. Sanitize all injected text/HTML via `nh3.clean(...)` and block `javascript:` URLs in `href`/`src` attributes.
  3. Wrap each block in `<div data-cms-block="<instanceId>">...</div>` and prefix custom CSS selectors with `[data-cms-block="<instanceId>"]` so styles never leak across blocks.
  4. Compile a tree-shaken, minified Tailwind CSS file (`bundle.<hash>.css`) using `pytailwindcss` scanning the hydrated HTML string so **only** used utility classes are included, then minify with `rcssmin`.
  5. Wrap block JavaScript in scoped IIFEs (`(function(root) { ... })(document.querySelector('[data-cms-block="..."]'));`), minify with `rjsmin`, and write `bundle.<hash>.js`.
  6. Write `index.html` atomically (via `tempfile` + `os.replace`) into `static/dist/pages/<page_id>/v<version_number>/`.

### Milestone 5: Custom Updatable Runtime Router (`app/services/router_service.py`, `app/blueprints/public_router.py`)
* Load all active `Route` rows into a thread-safe in-memory Python dictionary (`dict[str, CachedRoute]` guarded by `threading.RLock()`) during `create_app()` and refresh immediately whenever routes change or pages are published.
* Support arbitrary nested URLs (`/`, `/catalog`, `/category1`, `/category1/product1`, `/contact`), HTTP `301`/`302` redirects, active/inactive toggles, and automatic `301` redirect creation when a live URL path is renamed.
* Serve public `GET` requests directly from compiled static `index.html` files via `flask.send_file(..., conditional=True)` in `< 15ms` without executing MySQL queries on visitor traffic.

### Milestone 6: AI Co-Authoring & Full Admin Frontend (`app/services/ai_service.py`, `static/admin/*`)
* Implement `/api/ai/generate-block`, `/api/ai/generate-page`, and `/api/ai/transform-copy` using Pydantic JSON Schema Structured Outputs.
* Build all three Tailwind admin interfaces (`block-builder.html`, `page-builder.html`, `router-manager.html`) with shared navigation, JSON import/export modals, version history drawer, and AI assistant dialogs.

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

## 7. Complete REST API Specification (Flask Blueprints)

| Method | Endpoint | Purpose & Behavior |
| :--- | :--- | :--- |
| `GET` | `/api/blocks` | List all blocks (`?category=&search=`). |
| `POST` | `/api/blocks` | Create new master block; auto-extracts `fields_json` via BeautifulSoup if omitted. |
| `PUT` | `/api/blocks/<block_id>` | Update master block HTML/CSS/JS and fields. |
| `DELETE` | `/api/blocks/<block_id>` | Delete master block. |
| `GET` | `/api/blocks/<block_id>/export` | Download `<slug>.block.json` file. |
| `POST` | `/api/blocks/import` | Import `.block.json` (`?strategy=overwrite|duplicate|skip`). |
| `GET` | `/api/pages` | List all pages with draft/published version numbers and mapped routes. |
| `POST` | `/api/pages` | Create page + initial `v1` draft in `page_versions`. |
| `GET` | `/api/pages/<page_id>` | Get page details, current draft snapshot, and full `versions[]` history. |
| `PUT` | `/api/pages/<page_id>/draft` | Save edits to `current_draft_version_id` (`blocks_snapshot_json`, `seo_json`). |
| `POST` | `/api/pages/<page_id>/versions` | Commit immutable version snapshot (`vN + 1`) with commit `label`. |
| `POST` | `/api/pages/<page_id>/versions/<vid>/rollback` | Clone historical version `vid` into new version `vN + 1` as active draft. |
| `POST` | `/api/pages/<page_id>/publish` | Compile version into `static/dist/pages/<id>/v<N>/`, update `published_version_id`, reload route cache. |
| `GET` | `/api/pages/<page_id>/export` | Download `<slug>.page.json` (`?bundleBlocks=true` embeds master blocks). |
| `POST` | `/api/pages/import` | Import `.page.json`, optionally upsert `bundledBlocks`, create page + `v1`, optionally bind `suggestedRoute`. |
| `GET` | `/api/routes` | List all routes sorted by path hierarchy. |
| `POST` | `/api/routes` | Create route mapping normalized `path` -> `page_id` or `redirect_301/302`. |
| `PUT` | `/api/routes/<route_id>` | Update path, target page, or `is_active`; if `createRedirect=true` on path rename, inserts `301` redirect for old path. |
| `DELETE` | `/api/routes/<route_id>` | Remove route and reload thread-safe route cache. |
| `POST` | `/api/ai/generate-block` | Generate valid `block.schema.json` from natural language prompt using Pydantic structured output. |
| `POST` | `/api/ai/generate-page` | Select blocks from MySQL library and populate `values` from natural language prompt. |
| `POST` | `/api/ai/transform-copy` | Translate or rewrite all `values` in an existing page draft without touching HTML structure. |

---

## 8. Flask Catch-All Router & Path Guardrails (`public_router.py`)

Implement the Flask route handlers in exact precedence order so `/admin` and `/api` are never shadowed:
1. `/api/*` Blueprints (JSON REST endpoints)
2. `/admin/*` Blueprint (Admin HTML builders)
3. `/static/*` (Built-in Flask static assets & compiled `dist/` files)
4. `@public_bp.route("/", defaults={"subpath": ""}, methods=["GET"])` and `@public_bp.route("/<path:subpath>", methods=["GET"])`:
   * Normalizes incoming path (`contact/` -> `/contact`, empty -> `/`).
   * Rejects malformed traversal patterns (`..`, `//`) with `abort(400)`.
   * Performs an `O(1)` lookup in `router_service.resolve(normalized_path)`:
     * If `redirect_301` / `redirect_302` ➔ returns `flask.redirect(target, code=301|302)`.
     * If `page` and published artifact exists ➔ returns `flask.send_file(artifact_path, mimetype="text/html", conditional=True)`.
     * Otherwise ➔ returns `static/assets/404.html` with HTTP status `404`.

---

## 9. End-to-End Acceptance & Edge-Case Scenarios

Your implementation must cleanly satisfy all **10 scenarios** below:

1. **Seeded Out-of-the-Box Site (`python database/seed.py`):**
   * Pre-populates 3 starter blocks (*Hero Banner*, *3-Column Feature Grid*, *Contact & CTA Section*) and 5 published pages mapped to:
     * `/` ➔ Home Page
     * `/catalog` ➔ Catalog Overview Page
     * `/category1` ➔ Category 1 Landing Page
     * `/category1/product1` ➔ Product 1 Detail Page
     * `/contact` ➔ Contact Us Page
   * Visiting `http://localhost:5000/category1/product1` immediately serves the compiled static HTML page.
2. **Visual + Code Two-Way Sync & `data-field` Binding:**
   * Creating a block in `/admin/block-builder.html` via drag-and-drop or raw Tailwind HTML automatically detects `data-field` tags via BeautifulSoup and exposes editable inputs when added to a page.
3. **Instance Isolation Across Multiple Pages:**
   * Adding *Hero Banner* to both `/category1` and `/category1/product1` with different headlines and images compiles distinct static pages while keeping the master block template untouched in MySQL.
4. **Immutable Page Versioning & Non-Destructive Rollback:**
   * Committing `v1`, committing `v2`, publishing `v2`, and rolling back to `v1` creates `v3` as the new working draft while keeping `v2` live until `v3` is published.
5. **Zero-Downtime Route Reassignment:**
   * In `/admin/router-manager.html`, reassigning `/catalog` from Page A to Page B takes effect on the very next `GET /catalog` request without restarting Flask/Gunicorn.
6. **Automatic `301` SEO Redirects on URL Rename:**
   * Renaming `/category1/product1` to `/category1/product-alpha` with *"Create 301 Redirect"* enabled causes `GET /category1/product1` to return `HTTP 301` -> `/category1/product-alpha`, while `GET /category1/product-alpha` returns `HTTP 200`.
7. **Deactivating a Route:**
   * Toggling `is_active = False` on `/category1/product1` immediately serves `static/assets/404.html` with `HTTP 404` without deleting the page or its versions.
8. **Self-Contained JSON Export & Cross-Server Import:**
   * Exporting `/category1/product1` via `GET /api/pages/<id>/export?bundleBlocks=true`, wiping the database, and importing the `.page.json` file restores both the master blocks and the page cleanly.
9. **AI Page Generation & Translation:**
   * Calling `POST /api/ai/generate-page` with `"Build a contact page with a hero banner and a contact section for a French bakery"` generates a draft page using existing library blocks with tailored copy; calling `POST /api/ai/transform-copy` with `"Translate to French"` creates a French version snapshot.
10. **Security & Path Guardrails:**
    * Rejects route creation for reserved paths (`/admin`, `/api`, `/static`) or malformed traversal strings (`/../secret`) with `HTTP 400`.
    * Strips `<script>` tags and `onerror=` attributes from `data-field` values during static compilation via `nh3`.

---

## 10. Deliverables Checklist for Implementation
When generating the project files, provide:
1. Complete `requirements.txt` and `.env.example`.
2. Complete `database/schema.sql` and `database/seed.py` (pre-populating `/`, `/catalog`, `/category1`, `/category1/product1`, and `/contact` and compiling their initial static files so the app works immediately on first boot).
3. Complete Flask application source files (`run.py`, `app/__init__.py`, SQLAlchemy 2.0 `models.py`, Pydantic v2 schemas, service layer, Blueprints, `pytailwindcss` static compiler, and thread-safe custom router).
4. Complete frontend admin files (`block-builder.html`, `page-builder.html`, `router-manager.html`, and modular JS files) wired to the Flask REST API with JSON import/export and AI generation modals.
