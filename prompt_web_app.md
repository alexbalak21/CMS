# Master AI Engineering Prompt — Build the Unified Modular Platform (Flask + MySQL + Tailwind v4 + WeasyPrint)

> **System Directive for the AI Coding Assistant:**  
> You are acting as a Principal Full-Stack Software Architect and Senior Python / Flask / MySQL Engineer. Build the complete, production-ready **Modular Platform**—a unified Flask + MySQL modular monolith powering:
> 1. **Core Platform (`core`)**: Multi-tenant companies, RBAC users, private SHA-256 file vault (`X-Accel-Redirect`), and immutable audit logging.
> 2. **Module 01 — Public Website CMS & Static Compiler (`cms_mod`)**: Block & Page Builder (with AI Co-Authoring & JSON Import/Export), Tailwind v4 standalone CSS compiler (`site.<hash>.css`), `dist/routes.json` manifest, and zero-MySQL `public/index.php` static router (`/`, `/category1`, `/category1/category1_product1`).
> 3. **Module 02 — French B2B Quotes, Invoices & Credit Notes (`billing`)**: Gap-free transactional numbering (`DEV-2026-0001`, `FAC-2026-0001`, `AVO-2026-0001`), integer-cent calculations, immutable JSON snapshots, *avoirs* (credit notes), payment tracking, and archived A4 PDFs.
> 4. **Module 03 — Shared A4 HTML/CSS Template Builder (`a4_templates`)**: Print block + template builder powered by **WeasyPrint** with `@page` running headers/footers, SSRF-safe `url_fetcher`, and snapshot isolation.
> 5. **Module 04 — HPLC & Bio-Analysis Portal + Excel Importer (`analysis`)**: YAML-driven `.xlsx` blueprint parser (`row_records` & `key_value_columns`), staging review, rich-text narrative editor (`nh3`), and released PDF reports.
> 6. **Module 05 — Kits, Batches & Vials Production Tracker (`kits`)**: Work-order tracking (`kit_orders`), lot traceability (`kit_batches` linked to internal QC `analysis_runs`), and serialized `vials`.
> 7. **Module 06 — Client Customer Portal (`portal`)**: Strict `company_id`-isolated dashboard for released reports, issued invoices/*avoirs*, interactive analyte trend charts (handling `<LOQ`/`BLQ`/`ND`), and kit shipment tracking.
>
> **Mandatory Engineering Rules:**
> - **Zero Placeholders:** Every SQL DDL table, SQLAlchemy/PyMySQL repository method, Flask Blueprint, WeasyPrint renderer, Tailwind build pipeline, PHP router, and admin/portal HTML+JS UI must be 100% implemented. Never write `# TODO`, `pass`, or stubbed functions.
> - **Strict Invariant Enforcement:** Enforce every security, immutability, concurrency (`SELECT ... FOR UPDATE`, `fcntl.flock(build.lock)`), and tenant-isolation rule specified below.

---

## 1. Runtime Architecture & Deployment Topology

```text
                        ┌───────────────────────────────────────┐
                        │             NGINX REVERSE PROXY       │
                        └──────┬──────────────┬───────────┬─────┘
                               │              │           │
        Public Visitors        │              │           │  Internal /_protected/*
    (/, /category1/*, /assets) │              │           │  (X-Accel-Redirect only)
                               ▼              │           ▼
                   ┌───────────────────┐      │   ┌─────────────────────────┐
                   │  PHP-FPM / Nginx  │      │   │ /var/www/site/storage/  │
                   │  public/index.php │      │   │        private/         │
                   │  reads dist/*.html│      │   │ (PDFs, XLSX, Plots)     │
                   │  (0 MySQL queries)│      │   └─────────────────────────┘
                   └───────────────────┘      │               ▲
                                              │               │ X-Accel-Redirect
                                              ▼               │
                                  ┌───────────────────────────┴───┐
                                  │     GUNICORN + FLASK APP      │
                                  │   (/admin/*  and  /portal/*)  │
                                  └───┬───────────────────────┬───┘
                                      │                       │
                         fcntl.flock  │                       │ SQLAlchemy / PyMySQL
                         (build.lock) │                       │ (ACID Transactions)
                                      ▼                       ▼
                          ┌───────────────────┐   ┌───────────────────────┐
                          │   dist/ & public/ │   │       MYSQL 8.0       │
                          │ - pages/page-*.html   │ - core, cms, billing  │
                          │ - routes.json     │   │ - templates, analysis │
                          │ - site.<hash>.css │   │ - kits, audit_events  │
                          └───────────────────┘   └───────────────────────┘
```

### Core Platform Invariants
1. **Tenant Isolation:** `users.role = 'client_user'` **must** have `company_id IS NOT NULL`. Internal staff (`editor`, `developer`, `finance`, `analyst`, `reviewer`, `ops`, `admin`) **must** have `company_id IS NULL`. Every `/portal` query filters strictly by `current_user.company_id`—never by URL/query parameters.
2. **Private File Vault:** Sensitive files (`xlsx_raw`, `invoice_pdf`, `quote_pdf`, `credit_note_pdf`, `report_pdf`, `chromatogram`) live under `/var/www/site/storage/private/` (outside `public/`). Flask authorizes access and responds with `X-Accel-Redirect: /_protected/<storage_path>`.
3. **Document Immutability:** Issued commercial documents (`doc_number IS NOT NULL`) and released analysis reports (`status = 'released'`) freeze a `snapshot_json` / `frozen_data_json` and store a SHA-256 hashed PDF. Later edits to `companies`, `products`, or `print_templates` never mutate historical documents.
4. **Static Public Performance:** Anonymous traffic hits Nginx + `public/index.php` reading `dist/routes.json` and `dist/pages/page-<id>.html` with zero Gunicorn or MySQL involvement.

---

## 2. Exact Repository Layout

```text
/var/www/site/
├── nginx/
│   └── site.conf                         # Production Nginx config (/_protected/, /admin, /portal, PHP-FPM)
├── public/
│   ├── index.php                         # Clean-URL static router over dist/routes.json + HMAC draft preview
│   ├── assets/
│   │   ├── site.<hash>.css               # Compiled Tailwind v4 bundle (generated by compiler)
│   │   ├── css/custom.css                # Legacy/custom overrides
│   │   └── js/navbar.js                  # Public navbar interactivity
│   └── uploads/                          # Public CMS images only
├── dist/                                 # Outside web root (disposable; rebuilt via `manage.py rebuild-all`)
│   ├── routes.json                       # Atomic route lookup map for public/index.php
│   ├── sitemap.xml                       # Auto-generated XML sitemap of active public routes
│   ├── 404.html                          # Compiled 404 page
│   ├── pages/                            # Published static HTML: page-<id>.html
│   └── previews/                         # Draft previews: page-<id>.draft.html
├── storage/
│   ├── private/                          # Never exposed directly; served only via X-Accel-Redirect
│   │   ├── xlsx/
│   │   ├── billing/
│   │   ├── reports/
│   │   └── plots/
│   ├── build/
│   │   └── block_templates.html          # Dumped block templates scanned by Tailwind v4 CLI
│   └── locks/
│       └── build.lock                    # fcntl.flock file serializing static builds
└── cms/
    ├── requirements.txt                  # Flask, SQLAlchemy, PyMySQL, WeasyPrint, openpyxl, PyYAML, nh3, Pydantic, openai/google-genai
    ├── .env.example                      # DB credentials, SECRET_KEY, PREVIEW_HMAC_SECRET, AI_PROVIDER, AI_API_KEY
    ├── wsgi.py                           # Gunicorn entry point
    ├── manage.py                         # CLI: `init-db`, `seed`, `rebuild-all`, `verify-hashes`
    ├── styles/
    │   └── input.css                     # Tailwind v4 entry (@import "tailwindcss"; @source ...)
    └── app/
        ├── __init__.py                   # Flask app factory registering all 7 module blueprints
        ├── config.py                     # Environment configuration
        ├── extensions.py                 # SQLAlchemy db, CSRF/session security
        ├── core/
        │   ├── models.py                 # Company, User, StoredFile, AuditEvent
        │   ├── auth.py                   # Login/logout, `@require_roles(...)`, `@require_portal_user`
        │   ├── files.py                  # SHA-256 atomic file writer + `send_protected_file()` (X-Accel-Redirect)
        │   └── audit.py                  # `log_audit_event(actor_id, entity_type, entity_id, action, meta)`
        ├── cms_mod/                      # Module 01: Public Website CMS, Block/Page Builder, AI & Static Compiler
        │   ├── models.py                 # Page, Category, Product (extended), Route, Block, BlockRevision, PageBlock, NavItem
        │   ├── schemas.py                # Pydantic schemas for block/page JSON import/export & AI generation
        │   ├── compiler.py               # `build.lock` compiler: renders HTML, runs Tailwind v4 CLI, hashes CSS, writes dist/
        │   ├── ai_assistant.py           # AI Block Generator, AI Page Builder, AI Copy Translator/Rewriter
        │   └── routes.py                 # `/admin/cms/*` views + JSON import/export + AI endpoints
        ├── billing/                      # Module 02: Quotes, Invoices & Credit Notes
        │   ├── models.py                 # DocSequence, CommercialDoc, CommercialDocLine, Payment
        │   ├── services.py               # Transactional `SELECT ... FOR UPDATE` numbering, cents math, snapshot freezing, avoir creation
        │   └── routes.py                 # `/admin/billing/*` CRUD, issuance, payment recording, PDF download
        ├── a4_templates/                 # Module 03: Shared A4 HTML/CSS Template Builder
        │   ├── models.py                 # PrintBlock, PrintTemplate, PrintTemplateBlock
        │   ├── renderer.py               # WeasyPrint renderer with `print.css`, `{{field}}` / `{{#rows}}` engine, SSRF-safe `url_fetcher`
        │   └── routes.py                 # `/admin/templates/*` visual & developer template builder + sample PDF preview
        ├── analysis/                     # Module 04: HPLC/Bio Analysis & Excel Blueprint Importer
        │   ├── models.py                 # AnalysisRun, Sample, ImportBlueprint, ImportBatch, AnalysisResult, AnalysisReport
        │   ├── importer.py               # `openpyxl` parser for `row_records` & `key_value_columns` YAML blueprints + `<LOQ`/`BLQ`/`ND` rules
        │   ├── services.py               # Staging commit transaction, explicit result correction audit, PDF report release
        │   └── routes.py                 # `/admin/analysis/*` runs, Excel upload/staging, narrative editor (`nh3`), report release
        ├── kits/                         # Module 05: Kits, Batches & Vials Production Tracker
        │   ├── models.py                 # KitOrder, KitBatch, Vial
        │   ├── services.py               # Work-order lifecycle, batch lot creation, QC `analysis_run_id` linking, vial allocation
        │   └── routes.py                 # `/admin/kits/*` orders, batches, vials management
        ├── portal/                       # Module 06: Customer Portal
        │   └── routes.py                 # `/portal/*` company-scoped dashboard, reports, invoices, trend charts (Chart.js), kit tracking
        └── templates/                    # Jinja2 admin & portal UI templates (Tailwind-styled)
            ├── base_admin.html
            ├── base_portal.html
            ├── cms/                      # block_builder.html, page_builder.html, nav_editor.html, route_manager.html
            ├── billing/                  # doc_list.html, doc_editor.html, doc_detail.html
            ├── a4_templates/             # template_list.html, template_builder.html
            ├── analysis/                 # run_list.html, run_detail.html, import_staging.html, report_editor.html
            ├── kits/                     # order_list.html, batch_detail.html
            └── portal/                   # dashboard.html, reports.html, invoices.html, trends.html, kits.html
```

---

## 3. Complete Unified MySQL 8.0 Database Schema (`database/schema.sql`)

All tables use `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`. Implement every table and foreign key below in strict dependency order:

```sql
CREATE DATABASE IF NOT EXISTS modular_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE modular_platform;

-- ============================================================================
-- CORE ENTITIES
-- ============================================================================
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

-- ============================================================================
-- MODULE 01: PUBLIC CMS, CATALOG & STATIC COMPILER
-- ============================================================================
CREATE TABLE pages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(190) NOT NULL,
  meta_description VARCHAR(320) NOT NULL DEFAULT '',
  page_type ENUM('standard', 'home', 'category', 'product', 'not_found') NOT NULL DEFAULT 'standard',
  status ENUM('draft', 'published') NOT NULL DEFAULT 'draft',
  published_at TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  page_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_categories_page FOREIGN KEY (page_id) REFERENCES pages(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE products (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(190) NOT NULL,
  summary TEXT NULL,
  unit_price_ht_cents BIGINT NOT NULL DEFAULT 0,
  vat_rate_bps SMALLINT UNSIGNED NOT NULL DEFAULT 2000,
  category_id INT UNSIGNED NULL,
  slug VARCHAR(140) NULL,
  page_id INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_cat_slug (category_id, slug),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
  CONSTRAINT fk_products_page FOREIGN KEY (page_id) REFERENCES pages(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE routes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  path VARCHAR(255) NOT NULL UNIQUE,
  target_type ENUM('page', 'category', 'product', 'redirect') NOT NULL,
  target_id INT UNSIGNED NULL,
  redirect_to VARCHAR(255) NULL,
  http_code SMALLINT UNSIGNED NOT NULL DEFAULT 301,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blocks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  schema_json JSON NOT NULL,
  html_template MEDIUMTEXT NOT NULL,
  custom_css MEDIUMTEXT NOT NULL,
  js MEDIUMTEXT NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE block_revisions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  block_id INT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL,
  schema_json JSON NOT NULL,
  html_template MEDIUMTEXT NOT NULL,
  custom_css MEDIUMTEXT NOT NULL,
  js MEDIUMTEXT NOT NULL,
  edited_by INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cms_block_rev FOREIGN KEY (block_id) REFERENCES blocks(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE page_blocks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  page_id INT UNSIGNED NOT NULL,
  block_id INT UNSIGNED NOT NULL,
  content_json JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  KEY idx_pb_page_order (page_id, sort_order),
  CONSTRAINT fk_pb_page FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE,
  CONSTRAINT fk_pb_block FOREIGN KEY (block_id) REFERENCES blocks(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE nav_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  location ENUM('header', 'footer') NOT NULL DEFAULT 'header',
  parent_id INT UNSIGNED NULL,
  label VARCHAR(100) NOT NULL,
  route_id INT UNSIGNED NULL,
  external_url VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_nav_parent FOREIGN KEY (parent_id) REFERENCES nav_items(id) ON DELETE CASCADE,
  CONSTRAINT fk_nav_route FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MODULE 03: SHARED A4 HTML/CSS TEMPLATE BUILDER
-- ============================================================================
CREATE TABLE print_blocks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  domain ENUM('shared', 'billing', 'analysis') NOT NULL DEFAULT 'shared',
  schema_json JSON NOT NULL,
  html_template MEDIUMTEXT NOT NULL,
  css MEDIUMTEXT NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE print_templates (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  domain ENUM('billing', 'analysis') NOT NULL,
  page_margins_mm VARCHAR(40) NOT NULL DEFAULT '18 15 20 15',
  header_html MEDIUMTEXT NOT NULL,
  footer_html MEDIUMTEXT NOT NULL,
  custom_css MEDIUMTEXT NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE print_template_blocks (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  template_id INT UNSIGNED NOT NULL,
  block_id INT UNSIGNED NOT NULL,
  defaults_json JSON NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  KEY idx_ptb_tpl_order (template_id, sort_order),
  CONSTRAINT fk_ptb_tpl FOREIGN KEY (template_id) REFERENCES print_templates(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptb_block FOREIGN KEY (block_id) REFERENCES print_blocks(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MODULE 02: QUOTES, INVOICES & CREDIT NOTES
-- ============================================================================
CREATE TABLE doc_sequences (
  doc_type ENUM('quote', 'invoice', 'credit_note') NOT NULL,
  fiscal_year SMALLINT UNSIGNED NOT NULL,
  last_number INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (doc_type, fiscal_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE commercial_docs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  doc_type ENUM('quote', 'invoice', 'credit_note') NOT NULL,
  doc_number VARCHAR(40) NULL UNIQUE,
  status ENUM('draft', 'sent', 'accepted', 'rejected', 'issued', 'paid', 'cancelled') NOT NULL DEFAULT 'draft',
  company_id INT UNSIGNED NOT NULL,
  source_doc_id INT UNSIGNED NULL,
  template_id INT UNSIGNED NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'EUR',
  issue_date DATE NULL,
  due_date DATE NULL,
  valid_until DATE NULL,
  total_ht_cents BIGINT NOT NULL DEFAULT 0,
  total_tva_cents BIGINT NOT NULL DEFAULT 0,
  total_ttc_cents BIGINT NOT NULL DEFAULT 0,
  snapshot_json JSON NULL,
  pdf_file_id INT UNSIGNED NULL,
  created_by INT UNSIGNED NOT NULL,
  issued_at TIMESTAMP NULL DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_cdoc_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_cdoc_source FOREIGN KEY (source_doc_id) REFERENCES commercial_docs(id),
  CONSTRAINT fk_cdoc_tpl FOREIGN KEY (template_id) REFERENCES print_templates(id),
  CONSTRAINT fk_cdoc_pdf FOREIGN KEY (pdf_file_id) REFERENCES stored_files(id),
  CONSTRAINT fk_cdoc_user FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE commercial_doc_lines (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  doc_id INT UNSIGNED NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  item_kind ENUM('analysis_service', 'kit_product', 'custom') NOT NULL DEFAULT 'custom',
  ref_id INT UNSIGNED NULL,
  description VARCHAR(400) NOT NULL,
  quantity DECIMAL(12, 3) NOT NULL DEFAULT 1.000,
  unit_label VARCHAR(40) NOT NULL DEFAULT 'unit',
  unit_price_ht_cents BIGINT NOT NULL,
  vat_rate_bps SMALLINT UNSIGNED NOT NULL DEFAULT 2000,
  line_ht_cents BIGINT NOT NULL,
  line_tva_cents BIGINT NOT NULL,
  line_ttc_cents BIGINT NOT NULL,
  CONSTRAINT fk_cdline_doc FOREIGN KEY (doc_id) REFERENCES commercial_docs(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id INT UNSIGNED NOT NULL,
  amount_cents BIGINT NOT NULL,
  paid_at DATE NOT NULL,
  method ENUM('bank_transfer', 'card', 'cheque', 'other') NOT NULL DEFAULT 'bank_transfer',
  reference VARCHAR(120) NOT NULL DEFAULT '',
  recorded_by INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pay_invoice FOREIGN KEY (invoice_id) REFERENCES commercial_docs(id),
  CONSTRAINT fk_pay_user FOREIGN KEY (recorded_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MODULE 04: ANALYSIS PORTAL & EXCEL BLUEPRINT IMPORTER
-- ============================================================================
CREATE TABLE analysis_runs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_code VARCHAR(50) NOT NULL UNIQUE,
  company_id INT UNSIGNED NOT NULL,
  assay_type ENUM('hplc', 'bioassay', 'elisa', 'other') NOT NULL,
  method_ref VARCHAR(120) NOT NULL DEFAULT '',
  instrument VARCHAR(120) NOT NULL DEFAULT '',
  status ENUM('open', 'review', 'released') NOT NULL DEFAULT 'open',
  performed_at DATE NULL,
  released_at TIMESTAMP NULL DEFAULT NULL,
  released_by INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_arun_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_arun_releaser FOREIGN KEY (released_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE samples (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_id INT UNSIGNED NOT NULL,
  company_id INT UNSIGNED NOT NULL,
  sample_code VARCHAR(80) NOT NULL,
  client_ref VARCHAR(120) NOT NULL DEFAULT '',
  matrix VARCHAR(80) NOT NULL DEFAULT '',
  received_at DATE NULL,
  UNIQUE KEY uq_run_sample (run_id, sample_code),
  CONSTRAINT fk_sample_run FOREIGN KEY (run_id) REFERENCES analysis_runs(id),
  CONSTRAINT fk_sample_company FOREIGN KEY (company_id) REFERENCES companies(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE import_blueprints (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(140) NOT NULL,
  orientation ENUM('row_records', 'key_value_columns') NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  spec_yaml MEDIUMTEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE import_batches (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_id INT UNSIGNED NOT NULL,
  blueprint_id INT UNSIGNED NOT NULL,
  blueprint_version INT UNSIGNED NOT NULL,
  raw_file_id INT UNSIGNED NOT NULL,
  status ENUM('staged', 'committed', 'rejected') NOT NULL DEFAULT 'staged',
  staged_rows_json JSON NOT NULL,
  warnings_json JSON NOT NULL,
  committed_by INT UNSIGNED NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ibatch_run FOREIGN KEY (run_id) REFERENCES analysis_runs(id),
  CONSTRAINT fk_ibatch_bp FOREIGN KEY (blueprint_id) REFERENCES import_blueprints(id),
  CONSTRAINT fk_ibatch_file FOREIGN KEY (raw_file_id) REFERENCES stored_files(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE analysis_results (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_id INT UNSIGNED NOT NULL,
  sample_id INT UNSIGNED NOT NULL,
  import_batch_id INT UNSIGNED NULL,
  injection_no SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  analyte VARCHAR(120) NOT NULL,
  metric VARCHAR(80) NOT NULL,
  value_num DECIMAL(18, 6) NULL,
  qualifier ENUM('none', 'lt_loq', 'blq', 'nd', 'gt_uloq') NOT NULL DEFAULT 'none',
  raw_value VARCHAR(60) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT '',
  retention_min DECIMAL(10, 4) NULL,
  dilution_factor DECIMAL(12, 4) NULL,
  KEY idx_ares_sample_analyte (sample_id, analyte),
  CONSTRAINT fk_ares_run FOREIGN KEY (run_id) REFERENCES analysis_runs(id),
  CONSTRAINT fk_ares_sample FOREIGN KEY (sample_id) REFERENCES samples(id),
  CONSTRAINT fk_ares_batch FOREIGN KEY (import_batch_id) REFERENCES import_batches(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE analysis_reports (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  run_id INT UNSIGNED NOT NULL,
  template_id INT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  status ENUM('draft', 'in_review', 'released', 'superseded') NOT NULL DEFAULT 'draft',
  sections_json JSON NOT NULL,
  frozen_data_json JSON NULL,
  pdf_file_id INT UNSIGNED NULL,
  author_id INT UNSIGNED NOT NULL,
  reviewer_id INT UNSIGNED NULL,
  released_at TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT fk_arep_run FOREIGN KEY (run_id) REFERENCES analysis_runs(id),
  CONSTRAINT fk_arep_tpl FOREIGN KEY (template_id) REFERENCES print_templates(id),
  CONSTRAINT fk_arep_pdf FOREIGN KEY (pdf_file_id) REFERENCES stored_files(id),
  CONSTRAINT fk_arep_author FOREIGN KEY (author_id) REFERENCES users(id),
  CONSTRAINT fk_arep_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MODULE 05: KITS, BATCHES & VIALS
-- ============================================================================
CREATE TABLE kit_orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(50) NOT NULL UNIQUE,
  company_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  status ENUM('ordered', 'queued', 'producing', 'qc_pending', 'ready', 'shipped', 'delivered') NOT NULL DEFAULT 'ordered',
  target_ship_date DATE NULL,
  tracking_number VARCHAR(120) NULL,
  internal_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_korder_company FOREIGN KEY (company_id) REFERENCES companies(id),
  CONSTRAINT fk_korder_product FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE kit_batches (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lot_code VARCHAR(80) NOT NULL UNIQUE,
  product_id INT UNSIGNED NOT NULL,
  qc_analysis_run_id INT UNSIGNED NULL,
  manufactured_at DATE NOT NULL,
  expires_at DATE NOT NULL,
  status ENUM('in_production', 'qc_hold', 'released', 'depleted', 'quarantined') NOT NULL DEFAULT 'in_production',
  internal_notes TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_kbatch_product FOREIGN KEY (product_id) REFERENCES products(id),
  CONSTRAINT fk_kbatch_qc_run FOREIGN KEY (qc_analysis_run_id) REFERENCES analysis_runs(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE vials (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  batch_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NULL,
  serial_code VARCHAR(100) NOT NULL UNIQUE,
  volume_ul DECIMAL(10, 2) NOT NULL,
  concentration VARCHAR(60) NOT NULL,
  storage_temp_c DECIMAL(5, 1) NOT NULL DEFAULT -20.0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_vial_batch FOREIGN KEY (batch_id) REFERENCES kit_batches(id),
  CONSTRAINT fk_vial_order FOREIGN KEY (order_id) REFERENCES kit_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Detailed Module Specifications & Implementation Algorithms

### 4.1 Module 01: Public Website CMS, AI Assistant & Static Compiler (`app/cms_mod/`)
* **Block Schema & Versioning:**
  * `blocks.schema_json` defines typed fields: `text`, `textarea`, `richtext` (sanitized via `nh3`), `image`, `url`, `select` (full Tailwind utility strings only—never partial class interpolation like `bg-{{tone}}-600`), and `repeater`.
  * Saving a block increments `blocks.version` and snapshots the previous state into `block_revisions` for one-click developer rollback.
  * **JSON Import / Export:** Support exporting/importing individual blocks (`*.block.json`) and pages (`*.page.json` with optional `bundledBlocks`) validated via Pydantic.
  * **AI Co-Authoring (`ai_assistant.py`):**
    * `POST /admin/cms/ai/generate-block`: Generates valid Tailwind HTML + `schema_json` from a natural-language prompt.
    * `POST /admin/cms/ai/generate-page`: Selects blocks from `blocks` and populates `content_json` for a new page draft.
* **Atomic `build.lock` Static Compilation (`compiler.py`):**
  1. Acquire exclusive file lock: `fcntl.flock(lock_fd, fcntl.LOCK_EX)`.
  2. Render all target published pages (`dist/pages/page-<id>.html`) and draft previews (`dist/previews/page-<id>.draft.html`) using placeholder token `__SITE_CSS__`.
  3. Dump all `blocks.html_template` rows to `storage/build/block_templates.html`.
  4. Execute Tailwind v4 CLI: `tailwindcss -i cms/styles/input.css -o public/assets/.site.tmp.css --minify`.
  5. Compute SHA-256 prefix (first 10 chars) ➔ rename `.site.tmp.css` atomically via `os.replace()` to `public/assets/site.<hash>.css` (and clean up stale `site.*.css` files).
  6. Replace `__SITE_CSS__` with `/assets/site.<hash>.css` and atomically write `dist/pages/page-<id>.html`.
  7. Atomically rewrite `dist/routes.json` and `dist/sitemap.xml`.
  8. Release `build.lock`.
* **Public PHP Clean-URL Router (`public/index.php`):**
  * Normalizes duplicate/trailing slashes via `301` redirect (`/` stays `/`, `/category1/` ➔ `/category1`).
  * Checks `?preview=1`: validates an HMAC-SHA256 signed `cms_preview` cookie shared between Flask and PHP; if valid, streams `dist/previews/page-<id>.draft.html`.
  * Otherwise looks up `path` in `dist/routes.json`:
    * If `target_type === 'redirect'`, sends `header("Location: " . $route['redirect_to'], true, $route['http_code'])`.
    * Validates `page_id` against `/^[0-9]+$/`, sets `ETag` and `Last-Modified` headers, and streams `../dist/pages/page-<id>.html` with `readfile()`.
    * Returns `../dist/404.html` with HTTP `404` if not found.
  * **Cascading Category Renames:** Renaming `/category1` to `/biologics` cascades updates to `/category1/*` product routes, inserts `301` redirects from old URLs while detecting and blocking redirect loops/chains, and triggers a rebuild.

### 4.2 Module 02: Quotes, Invoices & Credit Notes (`app/billing/`)
* **Gap-Free Numbering & Issuance Transaction (`issue_commercial_doc(doc_id, actor_id)`):**
  1. Open explicit DB transaction.
  2. Lock `doc_sequences` row with `SELECT last_number FROM doc_sequences WHERE doc_type = :t AND fiscal_year = :y FOR UPDATE` (inserting `0` first if missing).
  3. Increment `last_number` and format `doc_number` (`DEV-2026-0001`, `FAC-2026-0001`, `AVO-2026-0001`).
  4. Recompute `line_ht_cents`, `line_tva_cents`, `line_ttc_cents` and document totals in integer cents (`ROUND(qty * unit_price_ht_cents)`).
  5. Freeze `snapshot_json` containing seller legal details (SIREN/SIRET/VAT/IBAN/BIC), buyer `companies` details at issuance time, line items, and tax breakdown.
  6. Render A4 PDF via Module 03 (`a4_templates/renderer.py`) strictly from `snapshot_json`.
  7. Write PDF atomically to `storage/private/billing/<year>/<doc_number>.pdf`, compute SHA-256, insert into `stored_files`, link `pdf_file_id`, set `status = 'issued'`, and commit. If PDF rendering fails, roll back completely so no sequence number gap occurs.
* **Immutability & Credit Notes (*Avoirs*):**
  * Reject `PUT`/`DELETE` on any doc where `doc_number IS NOT NULL` (`HTTP 409 Conflict`).
  * Creating an *avoir* generates a `credit_note` linked via `source_doc_id = invoice.id` with offsetting lines.

### 4.3 Module 03: Shared A4 HTML/CSS Template Builder (`app/a4_templates/`)
* Renders A4 HTML templates using **WeasyPrint** with dedicated `@page` rules (`size: A4; margin: 18mm 15mm 20mm 15mm;`, running `@top-left` header, `@bottom-left` footer, `@bottom-right` `"Page " counter(page) " / " counter(pages)`), `thead { display: table-header-group; }`, and `tr, .keep-together { break-inside: avoid; }`.
* **Safe Template Engine:** Supports `{{field}}` and `{{#rows}}...{{/rows}}` mustache-style substitution without `eval()`.
* **SSRF-Proof `url_fetcher`:** Pass a custom `url_fetcher` to `weasyprint.HTML(..., url_fetcher=safe_url_fetcher)` that resolves only whitelisted local paths under `/var/www/site/public/assets/` and `/var/www/site/storage/private/plots/`, rejecting all `http://`, `https://`, and arbitrary `file://` URIs.

### 4.4 Module 04: Analysis Portal & Excel Blueprint Importer (`app/analysis/`)
* **Blueprint Parser (`importer.py`):**
  * Parses YAML blueprints supporting both `row_records` (horizontal table headers) and `key_value_columns` (vertical labels in column A, samples across columns B, C, D...).
  * Opens workbooks with `openpyxl.load_workbook(path, data_only=True, read_only=True)`. Flags any formula cell whose cached value is `None` as a staging warning rather than silently coercing to `0`.
  * Normalizes values according to `decimal_separator` (e.g., `"12,45"` ➔ `Decimal("12.45")`) and sets qualifiers cleanly: `"<0.05"` / `"<LOQ"` ➔ `value_num = None, qualifier = 'lt_loq'`; `"BLQ"` ➔ `'blq'`; `"ND"` ➔ `'nd'`.
* **Staging ➔ Commit ➔ Report Release:**
  * Commits staged rows into `samples` and `analysis_results` (preserving `injection_no` for re-injections) inside a single transaction.
  * Analysts edit `sections_json` commentary via rich-text editor sanitized with `nh3`. Any manual edit to `analysis_results` requires a `reason` and writes an `audit_events` record.
  * Releasing a report freezes `frozen_data_json`, renders the A4 PDF via Module 03 into `storage/private/reports/`, marks any prior released report for that run as `superseded`, and makes the report visible in `/portal`.

### 4.5 Module 05 & 06: Kits/Batches/Vials & Customer Portal (`app/kits/`, `app/portal/`)
* **Kits (`kits`):** Manages `kit_orders` work-order states (`ordered` ➔ `queued` ➔ `producing` ➔ `qc_pending` ➔ `ready` ➔ `shipped` ➔ `delivered`), links `kit_batches.qc_analysis_run_id` to internal QC runs in Module 04, and assigns serialized `vials` to orders.
* **Customer Portal (`portal`):**
  * All queries enforce `WHERE company_id = current_user.company_id`.
  * Displays only `released` analysis reports, `issued`/`paid` invoices and *avoirs* (streamed via `X-Accel-Redirect`), interactive Chart.js analyte trends (plotting `value_num` where `qualifier == 'none'` while displaying `<LOQ`/`BLQ`/`ND` points as flagged markers in tooltips), and client-safe kit order statuses (hiding `internal_notes`).

---

## 5. End-to-End Acceptance & Integration Scenarios

Your implementation must pass all **12 acceptance cases** below:

1. **Zero-MySQL Public Static Delivery:** Requesting `/`, `/category1`, and `/category1/category1_product1` via Nginx + `public/index.php` returns `HTTP 200` with `ETag` headers and zero Gunicorn/MySQL queries; public HTML loads `site.<hash>.css` with zero Bootstrap dependencies.
2. **Draft Preview Isolation:** Editing a CMS page and clicking **Preview** sets the HMAC-signed `cms_preview` cookie and renders `dist/previews/page-<id>.draft.html` on `?preview=1`, while anonymous visitors still see the published `dist/pages/page-<id>.html`.
3. **Cascading Category Rename & `301` Redirects:** Renaming `/category1` to `/biologics` updates header/footer `nav_items`, recompiles affected pages under `build.lock`, and returns `HTTP 301` for `/category1` and `/category1/category1_product1` while blocking redirect loops.
4. **CMS Block/Page JSON Portability & AI Generation:** Exporting a CMS page as `.page.json`, importing it, or generating a new block/page via `/admin/cms/ai/*` produces valid `schema_json` + Tailwind markup that compiles cleanly.
5. **Gap-Free French Invoice Numbering & Immutability:** Concurrent issuance of two invoices allocates `FAC-2026-0001` and `FAC-2026-0002` with zero gaps; modifying `companies.billing_address` afterward leaves `FAC-2026-0001`'s `snapshot_json` and archived PDF unchanged; `PUT` on an issued invoice returns `HTTP 409`.
6. **Invoice Correction via Credit Note (*Avoir*):** Issuing a credit note against `FAC-2026-0001` generates `AVO-2026-0001` with `source_doc_id` pointing to the original invoice without mutating `FAC-2026-0001`.
7. **WeasyPrint Pagination & SSRF Protection:** Rendering a 45-row HPLC report repeats `<thead>` cleanly across page breaks without splitting table rows; passing `http://169.254.169.254/` or `/etc/passwd` inside template HTML is blocked by `safe_url_fetcher`.
8. **Excel Blueprint Parsing (`row_records` & `key_value_columns`):** Uploading `.xlsx` files with French comma decimals (`12,45`) and `<0.05` / `BLQ` / `ND` strings stages exact `Decimal` values and qualifiers; formula cells with `None` cached values trigger staging warnings instead of `0`.
9. **Analysis Report Release & Versioning:** Releasing a report freezes `frozen_data_json`, stores the SHA-256 PDF in `storage/private/reports/`, and re-issuing creates `version = 2` while marking `version = 1` as `superseded`.
10. **Kit Batch QC Linking:** Linking a `kit_batch` to an `analysis_run` via `qc_analysis_run_id` displays QC release status on `/admin/kits` while keeping `internal_notes` hidden from `/portal`.
11. **Multi-Tenant Portal Isolation & Private Downloads:** Logged in as `client_user` for Company A, `/portal` lists only Company A's released reports, issued invoices, and kit orders; attempting to download Company B's invoice PDF returns `HTTP 403/404`, while downloading Company A's PDF succeeds via `X-Accel-Redirect: /_protected/...`.
12. **Portal Trend Chart Qualifier Handling:** Viewing analyte trends in `/portal` plots numeric `value_num` points cleanly without crashing on `<LOQ` / `ND` rows, flagging censored points in chart tooltips.

---

## 6. Deliverables Checklist
Generate the complete, runnable repository in logical, copy-pasteable sections:
1. `nginx/site.conf`, `public/index.php`, `cms/requirements.txt`, `cms/.env.example`, and `cms/styles/input.css`.
2. `database/schema.sql` and `cms/manage.py` (including `init-db`, `seed`, `rebuild-all`, and `verify-hashes` CLI commands).
3. `cms/wsgi.py` and `cms/app/` (`__init__.py`, `config.py`, `extensions.py`, and all `core/` modules).
4. All 6 feature modules (`cms_mod/`, `billing/`, `a4_templates/`, `analysis/`, `kits/`, `portal/`) with complete services, SQLAlchemy models, and Flask Blueprints.
5. Complete Jinja2 + Tailwind CSS + Vanilla JS templates for `/admin/*` and `/portal/*`.
