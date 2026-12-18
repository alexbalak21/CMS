# Modular Platform — Master Architecture & Implementation Plan (`master_plan.md`)

**Version:** 2.0  
**Date:** December 2026  
**Target Stack:** Python 3.11+ (Flask + Gunicorn), MySQL 8.0+ (InnoDB), Nginx, PHP-FPM (`public/index.php`), Tailwind CSS v4 CLI, WeasyPrint, OpenPyXL  

---

## 1. Platform Vision & Runtime Split

One **Flask + MySQL** modular monolith powers internal authoring, French B2B billing, HPLC/bio-analysis workflows, kit & batch production tracking, and the multi-tenant customer portal. Public marketing and catalog pages compile to static HTML (`dist/`) with a single tree-shaken **Tailwind v4** bundle (`site.<hash>.css`) served directly by Nginx + **`public/index.php`** so anonymous visitor traffic never hits `gunicorn` or MySQL.

### 1.1 Module Map & Ownership Matrix

| Module | Spec File | URL Prefix | Authorized Roles | Primary Storage & Artifacts |
| :--- | :--- | :--- | :--- | :--- |
| **Core Platform** | `00_core_platform.md` | `/auth`, `/_protected` | All authenticated users | MySQL (`companies`, `users`, `stored_files`, `audit_events`) + `storage/private/` |
| **01. Public CMS & Compiler** | `01_cms_public.md` | `/`, `/admin/cms` | `editor`, `developer`, `admin` | MySQL (`pages`, `blocks`, `routes`) + `dist/` + `public/assets/site.<hash>.css` |
| **02. Quotes, Invoices & Credit Notes** | `02_billing_documents.md` | `/admin/billing` | `finance`, `admin` | MySQL (`commercial_docs`, `doc_sequences`, `payments`) + `storage/private/billing/` |
| **03. A4 Template Builder** | `03_a4_template_builder.md` | `/admin/templates` | `developer`, `admin` | MySQL (`print_blocks`, `print_templates`) + `print.css` + WeasyPrint |
| **04. Analysis & Excel Importer** | `04_analysis_importer.md` | `/admin/analysis` | `analyst`, `reviewer`, `admin` | MySQL (`analysis_runs`, `analysis_results`) + `storage/private/xlsx/` & `reports/` |
| **05. Kits, Batches & Vials** | `05_kits_batches.md` | `/admin/kits` | `ops`, `admin` | MySQL (`kit_orders`, `kit_batches`, `vials`) + QC link to Module 04 |
| **06. Customer Portal** | `06_customer_portal.md` | `/portal` | `client_user` | Strict `company_id`-filtered views over Modules 02, 04, and 05 |

### 1.2 Runtime Request Topology

```text
                       ┌──────────────────────────────────────────┐
                       │           NGINX REVERSE PROXY            │
                       └───┬─────────────────┬────────────────┬───┘
                           │                 │                │
    Public Visitors        │                 │                │ Internal /_protected/*
 (/, /category1/*, /assets)│                 │                │ (X-Accel-Redirect only)
                           ▼                 │                ▼
                ┌─────────────────────┐      │      ┌──────────────────────────┐
                │   PHP-FPM / Nginx   │      │      │ /var/www/site/storage/   │
                │   public/index.php  │      │      │         private/         │
                │  reads dist/*.html  │      │      │  (PDFs, XLSX, Plots)     │
                │  (0 MySQL queries)  │      │      └──────────────────────────┘
                └─────────────────────┘      │                    ▲
                                             │                    │ X-Accel-Redirect
                                             ▼                    │
                                 ┌────────────────────────────────┴───┐
                                 │      GUNICORN + FLASK MONOLITH     │
                                 │     (/admin/*, /portal/*, /auth)   │
                                 └───┬────────────────────────────┬───┘
                                     │                            │
                        fcntl.flock  │                            │ SQLAlchemy / PyMySQL
                        (build.lock) │                            │ (ACID Transactions)
                                     ▼                            ▼
                         ┌─────────────────────┐      ┌────────────────────────┐
                         │   dist/ & public/   │      │       MYSQL 8.0        │
                         │ - pages/page-*.html │      │ - Core + 6 Modules     │
                         │ - routes.json       │      │ - JSON Snapshots       │
                         │ - site.<hash>.css   │      │ - Audit Trail          │
                         └─────────────────────┘      └────────────────────────┘
```

### 1.3 Non-Negotiable Platform Invariants
1. **Strict Tenant Isolation:** `users.role = 'client_user'` **must** have `company_id IS NOT NULL`; internal staff roles (`editor`, `developer`, `finance`, `analyst`, `reviewer`, `ops`, `admin`) **must** have `company_id IS NULL`. Every `/portal` query filters `WHERE company_id = current_user.company_id` from the session—never from URL or query parameters.
2. **Private File Vault (`X-Accel-Redirect`):** Sensitive files (`xlsx_raw`, `invoice_pdf`, `quote_pdf`, `credit_note_pdf`, `report_pdf`, `chromatogram`) reside under `/var/www/site/storage/private/` outside the web root. Flask verifies role and `company_id` ownership, then returns `X-Accel-Redirect: /_protected/<storage_path>`.
3. **Immutable Historical Documents:** Issued quotes/invoices/credit notes (`doc_number IS NOT NULL`) and released analysis reports (`status = 'released'`) freeze a `snapshot_json` / `frozen_data_json` and archive a SHA-256 verified PDF. Subsequent edits to `companies`, `products`, or `print_templates` never rewrite history.
4. **Atomic Static Builds:** All public HTML, CSS, `routes.json`, and `sitemap.xml` mutations serialize through `fcntl.flock(/var/www/site/storage/locks/build.lock)` and swap files atomically via `os.replace()`.

---

## 2. Repository & Directory Architecture

```text
/var/www/site/
├── nginx/
│   └── site.conf                         # Nginx vhost: /_protected/, /admin, /portal, /assets, /uploads, index.php
├── public/                               # Nginx web root (anonymous accessible)
│   ├── index.php                         # Zero-MySQL clean-URL router + HMAC draft preview handler
│   ├── assets/
│   │   ├── site.<hash>.css               # Compiled, minified Tailwind v4 CSS bundle
│   │   ├── css/custom.css                # Navbar & legacy overrides during migration
│   │   └── js/navbar.js                  # Public interactive navigation script
│   └── uploads/                          # Public CMS images only
├── dist/                                 # Outside web root (disposable; regenerated via `manage.py rebuild-all`)
│   ├── routes.json                       # Atomic routing manifest consumed by public/index.php
│   ├── sitemap.xml                       # Auto-generated XML sitemap of active public URLs
│   ├── 404.html                          # Compiled 404 page
│   ├── pages/                            # Published static pages: page-<id>.html
│   └── previews/                         # Draft previews: page-<id>.draft.html
├── storage/
│   ├── private/                          # Never symlinked under public/
│   │   ├── xlsx/                         # Raw uploaded Excel assay workbooks
│   │   ├── billing/                      # Archived issued quote/invoice/avoir PDFs (<year>/<doc_number>.pdf)
│   │   ├── reports/                      # Released HPLC/bio analysis PDFs
│   │   └── plots/                        # Private chromatogram figures embedded in reports
│   ├── build/
│   │   └── block_templates.html          # Dumped block markup scanned by Tailwind v4 CLI
│   └── locks/
│       └── build.lock                    # Advisory lock file serializing static builds
└── cms/
    ├── requirements.txt                  # Flask, SQLAlchemy, PyMySQL, WeasyPrint, openpyxl, PyYAML, nh3, Pydantic, openai/google-genai
    ├── .env.example                      # DB_*, SECRET_KEY, PREVIEW_HMAC_SECRET, AI_PROVIDER, AI_API_KEY
    ├── wsgi.py                           # Gunicorn WSGI entry point
    ├── manage.py                         # CLI: `init-db`, `seed`, `rebuild-all`, `verify-hashes`
    ├── database/
    │   └── schema.sql                    # Complete MySQL 8.0 DDL for Core + Modules 01–06
    ├── styles/
    │   └── input.css                     # Tailwind v4 entry (@import "tailwindcss"; @source ...)
    └── app/
        ├── __init__.py                   # Flask app factory `create_app()`
        ├── config.py                     # Environment & path settings
        ├── extensions.py                 # SQLAlchemy `db` & session helpers
        ├── core/                         # Shared Core Module
        │   ├── models.py                 # Company, User, StoredFile, AuditEvent
        │   ├── auth.py                   # Session auth, `@require_roles(...)`, `@require_portal_user`
        │   ├── files.py                  # Atomic SHA-256 file writer + `send_protected_file()`
        │   └── audit.py                  # `log_audit_event(...)`
        ├── cms_mod/                      # Module 01: Public CMS, Block/Page Builder, AI & Static Compiler
        │   ├── models.py                 # Page, Category, Product, Route, Block, BlockRevision, PageBlock, NavItem
        │   ├── schemas.py                # Pydantic schemas for JSON import/export & AI structured generation
        │   ├── compiler.py               # `build.lock` compiler: HTML hydration, Tailwind v4 CLI, atomic swaps
        │   ├── ai_assistant.py           # AI Block Generator, AI Page Builder, AI Copy Translator/Rewriter
        │   └── routes.py                 # `/admin/cms/*` views + JSON import/export + AI endpoints
        ├── billing/                      # Module 02: Quotes, Invoices & Credit Notes
        │   ├── models.py                 # DocSequence, CommercialDoc, CommercialDocLine, Payment
        │   ├── services.py               # `SELECT ... FOR UPDATE` numbering, integer-cent math, snapshot & PDF issuance
        │   └── routes.py                 # `/admin/billing/*` CRUD, issuance, credit notes, payments, downloads
        ├── a4_templates/                 # Module 03: Shared A4 HTML/CSS Template Builder
        │   ├── models.py                 # PrintBlock, PrintTemplate, PrintTemplateBlock
        │   ├── renderer.py               # WeasyPrint engine with `print.css`, `{{field}}` / `{{#rows}}`, SSRF-safe `url_fetcher`
        │   └── routes.py                 # `/admin/templates/*` visual & code template editors + sample preview
        ├── analysis/                     # Module 04: Analysis Portal & Excel Blueprint Importer
        │   ├── models.py                 # AnalysisRun, Sample, ImportBlueprint, ImportBatch, AnalysisResult, AnalysisReport
        │   ├── importer.py               # `openpyxl` parser for `row_records` & `key_value_columns` YAML specs
        │   ├── services.py               # Staging commit, audited result edits, PDF report release
        │   └── routes.py                 # `/admin/analysis/*` runs, Excel staging, rich-text editor (`nh3`), release
        ├── kits/                         # Module 05: Kits, Batches & Vials
        │   ├── models.py                 # KitOrder, KitBatch, Vial
        │   ├── services.py               # Work-order states, lot tracking, QC `analysis_run_id` linking, vial assignment
        │   └── routes.py                 # `/admin/kits/*` orders, batches, vials management
        ├── portal/                       # Module 06: Customer Portal
        │   └── routes.py                 # `/portal/*` company-scoped reports, invoices, trend charts, kit tracking
        └── templates/                    # Jinja2 admin & portal templates
            ├── base_admin.html
            ├── base_portal.html
            ├── cms/
            ├── billing/
            ├── a4_templates/
            ├── analysis/
            ├── kits/
            └── portal/
```

---

## 3. Shared Core Platform (`app/core/`)

### 3.1 Core Database Schema
```sql
CREATE TABLE companies (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  siren VARCHAR(9) NULL,
  siret VARCHAR(14) NULL,
  vat_number VARCHAR(32) NULL,
  billing_address TEXT NOT NULL,
  shipping_address TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  company_id INT UNSIGNED NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('editor', 'developer', 'finance', 'analyst', 'reviewer', 'ops', 'admin', 'client_user') NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_company FOREIGN KEY (company_id) REFERENCES companies(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stored_files (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  company_id INT UNSIGNED NULL,
  kind ENUM('xlsx_raw', 'invoice_pdf', 'quote_pdf', 'credit_note_pdf', 'report_pdf', 'chromatogram', 'other') NOT NULL,
  storage_path VARCHAR(255) NOT NULL UNIQUE,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  sha256 CHAR(64) NOT NULL,
  uploaded_by INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_files_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_files_user FOREIGN KEY (uploaded_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_id INT UNSIGNED NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id INT UNSIGNED NOT NULL,
  action VARCHAR(60) NOT NULL,
  meta_json JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_entity (entity_type, entity_id),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 3.2 Role-Based Access Control (RBAC) Matrix
* `admin`: Full access across all `/admin/*` modules, user management, and audit logs.
* `developer`: CMS Block Builder (`blocks`, `block_revisions`), A4 Template Code Mode (`print_blocks`, `print_templates`), and CMS pages/routes.
* `editor`: CMS Page Builder (`pages`, `page_blocks`), Navigation (`nav_items`), Routes (`routes`), and AI CMS assistants.
* `finance`: Quotes, invoices, credit notes, payment recording (`commercial_docs`, `payments`), and company billing info.
* `analyst`: Analysis runs, Excel blueprint imports, staging review, draft report authoring (`analysis_runs`, `import_batches`, `analysis_reports`).
* `reviewer`: All `analyst` permissions plus final sign-off and release of `analysis_reports` to `/portal`.
* `ops`: Kit orders, production batches, QC run linking, and vial serial assignment (`kit_orders`, `kit_batches`, `vials`).
* `client_user`: Restricted strictly to `/portal/*` endpoints scoped to `user.company_id`.

---

## 4. Detailed Module Specifications

---

### Module 01 — Public Website CMS, AI Co-Authoring & Static Compiler (`app/cms_mod/`)

#### 4.1 Purpose & Capabilities
* Allows non-coders (`editor`) to build and update pages, header/footer menus, and clean URLs (`/`, `/category1`, `/category1/category1_product1`) while developers (`developer`) author reusable Tailwind v4 blocks.
* **Block Schema & Revision History:**
  * `blocks.schema_json` supports typed fields: `text`, `textarea`, `richtext` (sanitized via `nh3`), `image`, `url`, `select` (full Tailwind utility strings only—never partial class interpolation like `bg-{{tone}}-600`), and `repeater`.
  * Every block edit increments `blocks.version` and writes a snapshot to `block_revisions` for developer rollback.
* **JSON Portability & AI Co-Authoring:**
  * Export/import single blocks (`*.block.json`) or full pages (`*.page.json` with optional `bundledBlocks`) validated via Pydantic.
  * AI Block Generator (`/admin/cms/ai/generate-block`) and AI Page Builder (`/admin/cms/ai/generate-page`) generate structured JSON matching `schema_json`.
* **Atomic Compilation Pipeline (`build.lock`):**
  1. Acquire exclusive lock on `storage/locks/build.lock` (`fcntl.flock`).
  2. Render published HTML pages (`dist/pages/page-<id>.html`) and draft previews (`dist/previews/page-<id>.draft.html`) with placeholder `__SITE_CSS__`.
  3. Dump all `blocks.html_template` rows to `storage/build/block_templates.html`.
  4. Run `tailwindcss -i cms/styles/input.css -o public/assets/.site.tmp.css --minify`.
  5. Hash CSS output ➔ `public/assets/site.<hash>.css` via `os.replace()`.
  6. Substitute `__SITE_CSS__` and write `dist/pages/page-<id>.html`, `dist/routes.json`, and `dist/sitemap.xml` atomically.
* **Clean-URL PHP Router (`public/index.php`):**
  * Normalizes duplicate/trailing slashes (`301`), verifies HMAC-signed `cms_preview` cookie for `?preview=1`, resolves `dist/routes.json`, sets `ETag` + `Last-Modified`, and streams `dist/pages/page-<id>.html` with `readfile()`.
  * Blocks reserved paths (`admin`, `portal`, `assets`, `uploads`, `api`, `sitemap.xml`).
  * Cascading category renames (`/category1` ➔ `/biologics`) update child `/category1/*` paths, insert `301` redirects while preventing redirect loops, and recompile affected pages.

---

### Module 02 — Quotes, Invoices & Credit Notes (`app/billing/`)

#### 4.2 Purpose & French B2B Compliance Rules
1. **Strict Post-Issuance Immutability:** Once `doc_number IS NOT NULL` (`status = 'issued'`), all `PUT`/`DELETE` operations on the document and its lines are rejected (`HTTP 409`). Errors are corrected exclusively via a credit note (*avoir*) + replacement invoice.
2. **Gap-Free Sequential Numbering:** Allocated inside an ACID transaction using `SELECT last_number FROM doc_sequences WHERE doc_type = %s AND fiscal_year = %s FOR UPDATE` (e.g., `DEV-2026-0001`, `FAC-2026-0001`, `AVO-2026-0001`). If PDF rendering fails before commit, the transaction rolls back so no sequence number gap ever occurs.
3. **Integer-Cent Precision:** Unit prices, VAT rates (basis points, e.g., `2000` = `20.00%`), and totals are stored as `BIGINT` cents to eliminate floating-point rounding drift.
4. **Dual Archive:** Freezes `snapshot_json` (seller SIREN/SIRET/VAT/IBAN, buyer legal details, lines, tax breakdown) and stores the rendered A4 PDF in `storage/private/billing/<year>/<doc_number>.pdf` with SHA-256 verification.
5. **Lifecycle Links:**
   * **Quote ➔ Invoice:** Copies lines into a new `draft` invoice with `source_doc_id = quote.id` and marks quote `accepted`.
   * **Unbilled Analysis Runs:** Links `analysis_runs.id` onto invoice/quote lines (`item_kind = 'analysis_service'`).
   * **Payment Tracking:** Computes remaining balance dynamically from `SUM(payments.amount_cents)`.

---

### Module 03 — Shared A4 HTML/CSS Template Builder (`app/a4_templates/`)

#### 4.3 Purpose & Print Engine Guardrails
* Shared A4 document engine used by Module 02 (Quotes, Invoices, Credit Notes) and Module 04 (HPLC/Bio Analysis Reports).
* **Dedicated `print.css` + WeasyPrint:** Uses explicit `@page` rules (`size: A4; margin: 18mm 15mm 20mm 15mm;`, running headers/footers, `Page X / Y` counters, `thead { display: table-header-group; }`, `tr, .keep-together { break-inside: avoid; }`) rather than Tailwind v4 to guarantee predictable multi-page pagination.
* **Safe Templating & SSRF Guard:** Renders `{{field}}` and `{{#rows}}...{{/rows}}` without `eval()`. Supplies a custom `url_fetcher` to WeasyPrint that permits only local whitelisted asset/plot directories and blocks all external `http://`, `https://`, and arbitrary `file://` requests.

---

### Module 04 — Analysis Portal & Excel Blueprint Importer (`app/analysis/`)

#### 4.4 Purpose & Data Integrity Pipeline
1. **YAML Blueprint Parsing (`openpyxl`):**
   * Supports both `row_records` (tabular rows below a header row) and `key_value_columns` (field labels in column A, samples across columns B, C, D...).
   * Opens `.xlsx` files with `data_only=True, read_only=True`. Any formula cell with a `None` cached value raises a staging warning instead of defaulting to `0`.
   * Parses French comma decimals (`"12,45"` ➔ `Decimal("12.45")`) and censors qualifiers cleanly: `"<0.05"` / `"<LOQ"` ➔ `value_num = NULL, qualifier = 'lt_loq'`; `"BLQ"` ➔ `'blq'`; `"ND"` ➔ `'nd'`.
2. **Staging ➔ Audited Commit:**
   * Analysts inspect staged rows and warnings in `/admin/analysis/batches/<id>` before committing into `samples` and `analysis_results` (supporting multiple `injection_no` values per sample).
3. **Narrative Editing Without Data Drift:**
   * Analysts edit commentary sections (`summary`, `deviations`, `conclusion`) sanitized via `nh3`. Results tables remain locked to `analysis_results`; any manual correction to a measured value requires an explicit reason and writes an `audit_events` entry.
4. **Report Release & Versioning:**
   * Releasing a report freezes `frozen_data_json`, generates the A4 PDF via Module 03 into `storage/private/reports/`, marks any previous released report for that run as `superseded`, and publishes it to `/portal`.

---

### Module 05 — Kits, Batches & Vials Production Tracker (`app/kits/`)

#### 4.5 Purpose & Traceability Workflow
* Models long-lead biologics production as tracked work orders and serialized lots rather than generic e-commerce inventory:
  * **`kit_orders`**: Tracks client orders from `ordered` ➔ `queued` ➔ `producing` ➔ `qc_pending` ➔ `ready` ➔ `shipped` ➔ `delivered`, storing `target_ship_date`, `tracking_number`, and staff-only `internal_notes`.
  * **`kit_batches`**: Represents manufactured lots (`lot_code`, `manufactured_at`, `expires_at`, `status`). Links directly to Module 04 via `qc_analysis_run_id` so internal QC runs reuse the exact same HPLC/bioassay pipeline.
  * **`vials`**: Tracks individual serialized vials (`serial_code`, `volume_ul`, `concentration`, `storage_temp_c`) linked to `batch_id` and allocated to `order_id` upon fulfillment.

---

### Module 06 — Customer Portal (`app/portal/`)

#### 4.6 Purpose & Tenant-Scoped Views
* Self-service client portal accessible only to `role = 'client_user'`.
* **Zero-Trust Query Scoping:** Every database query filters `WHERE company_id = current_user.company_id`.
* **Portal Views:**
  1. **Released Analysis Reports (`/portal/reports`):** Lists `status = 'released'` reports and streams archived PDFs via `X-Accel-Redirect`.
  2. **Invoices & Credit Notes (`/portal/invoices`):** Lists issued/paid invoices and *avoirs* with payment status and PDF downloads.
  3. **Interactive Analyte Trend Charts (`/portal/trends`):** Queries `analysis_results` across runs for the company's samples, plotting `value_num` where `qualifier = 'none'` while rendering `<LOQ`, `BLQ`, and `ND` observations as annotated censored markers in tooltips.
  4. **Kit Order & Lot Tracking (`/portal/kits`):** Displays order stage, assigned `lot_code`s, expiration dates, and carrier `tracking_number` (strictly excluding `internal_notes`).

---

## 5. Cross-Module Event & Data Flows

| Trigger Event | Automated Cross-Module Action |
| :--- | :--- |
| **CMS Page / Category Published** | Acquires `build.lock`, dumps block templates, compiles `site.<hash>.css`, writes `dist/pages/*.html`, updates `dist/routes.json` & `dist/sitemap.xml`. |
| **CMS Category Slug Renamed** | Cascades new URL prefix to child products, updates `nav_items`, inserts `301` redirects in `routes`, and triggers atomic rebuild. |
| **Quote Accepted** | Clones lines into a new `draft` invoice (`source_doc_id = quote.id`) and locks quote as `accepted`. |
| **Invoice / Credit Note Issued** | Allocates gap-free `doc_number` (`FOR UPDATE`), freezes `snapshot_json`, compiles A4 PDF via Module 03, hashes SHA-256 into `stored_files`. |
| **Excel `.xlsx` Uploaded** | Hashes raw workbook into `storage/private/xlsx/`, parses via YAML blueprint into `import_batches` (`staged`), awaits analyst commit. |
| **Analysis Report Released** | Freezes `frozen_data_json`, compiles A4 PDF via Module 03 into `storage/private/reports/`, exposes report & trend data in `/portal`. |
| **Kit Batch QC Initiated** | Creates an `analysis_run` linked via `kit_batches.qc_analysis_run_id` so QC results feed batch release decisions. |

---

## 6. Phased Implementation & Delivery Roadmap

| Phase | Target Module(s) | Key Deliverables | Exit Criteria / Verification |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Core Platform (`core`) & Nginx Setup** | `schema.sql`, `companies`, `users`, RBAC decorators, `stored_files` SHA-256 vault, `X-Accel-Redirect` guard, `audit_events`. | `client_user` cannot access `/admin` or another company's `/_protected/` file. |
| **Phase 2** | **A4 Template Builder (`03`)** | `print_blocks`, `print_templates`, `print.css`, WeasyPrint renderer with SSRF-safe `url_fetcher` and running headers/footers. | 45-row table paginates with repeated `<thead>` and accurate `Page X / Y`; external URLs blocked. |
| **Phase 3** | **Analysis & Excel Importer (`04`)** | `openpyxl` parser (`row_records` + `key_value_columns`), staging UI, `nh3` narrative editor, audited value edits, PDF release. | French comma decimals (`1,234`) & `<LOQ`/`ND` parse cleanly; released PDFs archive with SHA-256. |
| **Phase 4** | **Public CMS & Compiler (`01`)** | Block/Page Builders, JSON import/export, AI assistants, `build.lock` Tailwind v4 compiler, `dist/routes.json`, `public/index.php`. | `/`, `/category1`, `/category1/category1_product1` serve `200` with 0 MySQL queries; renames emit `301`. |
| **Phase 5** | **Billing & Credit Notes (`02`)** | `doc_sequences` (`FOR UPDATE`), `commercial_docs`, `payments`, snapshot freezing, *avoirs* generation, Module 03 PDF archival. | Concurrent issuance yields gap-free numbers; issued docs return `409` on edit; PDFs match `snapshot_json`. |
| **Phase 6** | **Customer Portal (`06`)** | `/portal` dashboard, released reports, issued invoices/*avoirs*, Chart.js trend charts handling `<LOQ`/`ND`. | All queries strictly scoped to `current_user.company_id`; censored points plot safely. |
| **Phase 7** | **Kits, Batches & Vials (`05`)** | `kit_orders`, `kit_batches`, `vials`, QC `analysis_run_id` link, portal order/lot tracking view. | Batch QC links to Module 04 run; `internal_notes` never leak to `/portal`. |

---

## 7. Operations, Backups & Disaster Recovery

* **Daily Backups:** Run `mysqldump --single-transaction --routines --triggers modular_platform` alongside encrypted incremental sync of `/var/www/site/storage/private/` and `/var/www/site/public/uploads/`.
* **Quarterly Integrity Drills:** Restore MySQL + `storage/private/` to a staging environment and execute `python cms/manage.py verify-hashes` to confirm every file on disk matches `stored_files.sha256`.
* **Stateless `dist/` Recovery:** Because `dist/` is compiled purely from MySQL state, run `python cms/manage.py rebuild-all` at any time to regenerate all public HTML pages, `routes.json`, `sitemap.xml`, and `site.<hash>.css`.
