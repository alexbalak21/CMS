# MiniCMS — Comprehensive Project Description, Functional Features & Technical Specifications

**Document Version:** 1.0  
**Date:** December 2026  
**Architecture Paradigm:** JSON-Driven Authoring, Static Artifact Compilation, Dynamic Runtime Routing & AI-Assisted Content Generation  

---

## 1. Project Overview & Problem Statement

### 1.1 Background & Motivation
Modern Content Management Systems (CMS) typically force teams into a painful trade-off:
* **Traditional Monolithic CMS platforms** (e.g., WordPress, Drupal) rely on heavy server-side template rendering, brittle plugin ecosystems, and complex database queries on every page load—leading to sluggish performance, high hosting costs, and frequent security vulnerabilities.
* **Headless CMS platforms** (e.g., Strapi, Contentful, Sanity) provide clean structured data, but require developers to build, maintain, and redeploy a separate frontend application whenever layouts change—leaving non-technical users unable to visually design or rearrange pages independently.
* **Purely Static Site Generators** (e.g., Hugo, Eleventy, Astro) produce fast HTML/CSS/JS files, but require Git workflows, Markdown editing, and CLI build steps that intimidate non-technical content editors.

### 1.2 The MiniCMS Solution
**MiniCMS** bridges this gap by combining the **visual simplicity of a no-code drag-and-drop page builder**, the **structured data discipline of a headless CMS**, the **raw speed and security of static HTML/CSS/JS output**, and **native AI generation** at both the component and page levels.

MiniCMS is built on a core lifecycle:
> **Author in Structured JSON ➔ Version in Database ➔ Compile to Standalone HTML/CSS/JS ➔ Serve via Dynamic Updatable Router**

---

## 2. Target Personas & User Roles

| Persona | Technical Skill | Primary Responsibilities | Key Tools Used |
| :--- | :--- | :--- | :--- |
| **Content Editor / Marketer** | Non-Technical | Assembles pages from pre-approved blocks, edits text/images, uses AI to draft copy or generate landing pages, manages page versions, and publishes updates. | Page Builder, AI Assistant, Version History |
| **Designer / Frontend Builder** | Low-to-Medium (HTML/Tailwind) | Creates reusable content blocks visually or via Tailwind HTML/CSS code, defines editable `data-field` slots, and tests responsive breakpoints. | Block Builder, Block Library, JSON Import/Export |
| **Site Administrator / Developer** | Technical | Configures URL routing (`/`, `/catalog`, `/category1/product1`), manages 301 redirects, oversees static build outputs, and exports/imports full site backups. | Custom Router Manager, Static Compiler, API / DB |
| **AI Agent (LLM Integration)** | Automated | Generates new Tailwind block schemas from natural language prompts, populates multi-block pages from a brief, and translates or rewrites existing page content. | Structured JSON Output Pipeline |

---

## 3. Core Functional Modules & Detailed Feature Specifications

---

### Module 1: Block Builder (`block-builder.html`)
The **Block Builder** is a component-authoring studio where reusable UI sections (Heroes, Feature Grids, Pricing Tables, Testimonials, Contact Forms, Footers) are designed, parameterized, and saved to the central Block Library.

#### 1.1 Split-Screen Workspace Layout
* **Top Pane — Real-Time Responsive Preview (50% Viewport Height):**
  * Renders the active block inside an isolated preview stage styled with **Tailwind CSS**.
  * **Viewport Switcher:** Instant one-click toggles to test layout responsiveness across:
    * **Desktop:** `100%` fluid width
    * **Tablet:** `768px` fixed width centered container
    * **Mobile:** `375px` fixed width centered container
  * **Live Style Injection:** Any custom CSS written for the block is dynamically scoped and injected into the preview frame without affecting the CMS administration UI.
* **Bottom Pane — Dual-Mode Block Editor (50% Viewport Height):**
  * **Mode A: Visual Drag-and-Drop Editor:**
    * **Component Palette (Left Sidebar):** Draggable primitive and composite Tailwind elements:
      * Layout Containers (1-Column, 2-Column Responsive Grid, 3-Column Responsive Grid)
      * Typography (Headings `H1`–`H4`, Paragraphs, Badges)
      * Media (Responsive Images with aspect-ratio presets, Video embeds)
      * Interactive Elements (Primary/Secondary Buttons, Links, Cards)
    * **Interactive Dropzone Canvas (Center):** Visual stage supporting HTML5 drag-and-drop insertion, click-to-select highlighting (`2px` solid focus ring), and element deletion.
    * **Contextual Property Inspector (Right Sidebar):** Dynamically updates based on the selected DOM element:
      * Edit text content (`innerText`)
      * Edit image source (`src`) and `alt` accessibility text
      * Edit hyperlink destination (`href`)
      * Toggle Tailwind utility classes via user-friendly dropdowns (Text Alignment: `text-left`, `text-center`, `text-right`; Background Colors; Padding & Spacing; Border Radius)
      * **Editable Field Binding (`data-field`):** Mark any element as an editable slot (e.g., `data-field="headline"`) so non-technical users can edit it later in the Page Builder without touching layout code.
  * **Mode B: Raw Code Editor:**
    * Split dark-mode code editors for **HTML (Tailwind CSS classes)** and **Scoped Custom CSS** (plus optional **Block JavaScript**).
    * **Two-Way Synchronization:** Edits in Code Mode immediately update the Top Live Preview and rebuild the Visual Canvas; edits in Visual Mode serialize clean, stripped HTML back into Code Mode.

#### 1.2 Block Library & Prebuilt Starters
* Ships with production-ready starter templates (*Hero Banner*, *3-Column Feature Cards*, *Call-to-Action Banner*, *Contact Form*, *Footer*).
* Slide-over Library Drawer supporting **Save**, **Update**, **Duplicate**, **Search/Filter by Category**, and **Delete**.

---

### Module 2: Page Builder (`page-builder.html`)
The **Page Builder** is a distraction-free assembly workspace allowing non-technical users to construct complete webpages from saved blocks, manage page versions, and publish live output.

#### 2.1 Vertical 50/50 Split Workspace
* **Left Panel — Page Structure & Controls:**
  * **Page Metadata & SEO Bar:** Edit Page Title, Meta Description, OpenGraph social preview image, and active Version label.
  * **Block Library Picker:** Click or drag any block from the Block Library to append it to the current page stack.
  * **Page Stack (Ordered Block Tree):**
    * Displays the vertical sequence of blocks currently on the page.
    * **Reordering:** Smooth drag-and-drop sorting (via SortableJS) plus accessible **Move Up / Move Down** buttons.
    * **Instance-Level Content Editing:** Clicking **Edit** on a block in the stack opens a clean form generated from the block's `fields` schema (or detected `data-field` tags). Users update text, links, and images *strictly for that page instance* without altering the master template in the library.
    * **Block Removal & Duplication:** Clone a configured block instance within the same page or remove it cleanly.
* **Right Panel — Live Full-Page Preview:**
  * Real-time stitched preview combining all block instances in sequence with their hydrated values and isolated custom styles.

---

### Module 3: Data Storage & Immutable Page Versioning

#### 3.1 Hybrid Storage Architecture (Database + JSON Interchange)
* **Primary Persistence (Relational Database — SQLite for single-server / PostgreSQL for multi-user):**
  * Eliminates file-locking issues, supports concurrent editors, and guarantees relational integrity between pages, versions, and URL routes.
  * Stores structured block definitions and page trees in native `JSON` / `JSONB` columns.
* **Portable JSON Flat Files:**
  * Every Block, Page, or Full Site state adheres to a strict, documented JSON Schema (`block.schema.json` and `page.schema.json`) enabling offline backups, Git version control, and AI pipeline interchange.

#### 3.2 Page Versioning System
Every page maintains a complete, non-destructive history of changes:
1. **Working Draft (`draft`):** Auto-saved or manually saved work-in-progress state. Editing a draft never affects what visitors currently see on the live URL.
2. **Immutable Version Snapshots (`v1`, `v2`, `v3`, ...):**
   * Each snapshot freezes the complete `blocks_snapshot_json` array, SEO metadata, custom CSS/JS, timestamp, author (`user` or `ai`), and a human-readable commit note (e.g., *"Added summer promo banner"*).
3. **Version History Timeline & Rollback:**
   * Users can inspect any historical version in the Live Preview.
   * **One-Click Rollback:** Restoring `v2` when on `v5` creates a new version (`v6`) cloned from `v2`, preserving the entire audit trail without data loss.
4. **Live Pointer (`published_version_id`):**
   * Only one version is marked as **Published** at any time. Publishing compiles that snapshot and updates the live pointer atomically.

---

### Module 4: Static Compilation Engine (JSON ➔ HTML + CSS + JS)

When a user clicks **Publish** on a page version, the server-side **Static Compiler** transforms the JSON page definition into high-performance static assets:

1. **Field Hydration & Sanitization:**
   * Loads each block's master HTML template and injects instance `values` into matching `data-field` (text/HTML) and `data-field-href` / `data-field-src` attributes.
   * Sanitizes user inputs via DOMPurify to prevent Cross-Site Scripting (XSS) while preserving safe rich-text formatting.
2. **CSS Scoping & Tailwind Tree-Shaking:**
   * Wraps each block instance in a unique container (`<div data-block-inst="inst_01">`) and prefixes any block-level custom CSS rules to prevent style collisions across blocks.
   * Compiles only the Tailwind utility classes actually used across the page into a minified, cache-busted stylesheet (`page.<hash>.css`), eliminating the runtime overhead of the Tailwind CDN in production.
3. **JavaScript Isolation:**
   * Bundles any interactive block scripts (e.g., mobile menu toggles, accordions, form handlers) wrapped inside Immediately Invoked Function Expressions (IIFEs) scoped to the block's DOM node.
4. **SEO & HTML5 Document Generation:**
   * Outputs a clean, semantic `index.html` containing `<title>`, `<meta name="description">`, OpenGraph tags, canonical URL tags, preloaded CSS, hydrated block markup, and deferred JS.
5. **Atomic Deployment:**
   * Writes compiled files to `dist/pages/<page_id>/v<version_number>/` and atomically updates the active version pointer so live visitors experience zero downtime.

---

### Module 5: Custom Updatable Router (`router-manager.html`)

MiniCMS includes a dynamic, database-backed HTTP router that decouples **URL paths** from physical file folders on the server.

#### 5.1 Supported Routing Capabilities
* **Root Path:** `/` ➔ Maps to the designated Home Page.
* **Top-Level Pages:** `/catalog`, `/contact`, `/about`
* **Arbitrary Nested Hierarchies:**
  * `/category1` ➔ Category Landing Page
  * `/category1/product1` ➔ Specific Product Detail Page
  * `/category1/product2` ➔ Another Product Page
  * `/services/web-design/audit` ➔ Deep multi-segment routes
* **HTTP Redirects (`301` Permanent / `302` Temporary):**
  * Map legacy URLs or vanity links to new paths or external URLs.
  * **Auto-Redirect Protection:** When an administrator renames a live route (e.g., `/category1/old-slug` ➔ `/category1/product1`), MiniCMS offers a one-click option to automatically generate a `301` redirect from the old URL to preserve SEO equity.

#### 5.2 Path Normalization & Guardrails
* Automatically enforces leading slashes (`/contact`) and strips trailing slashes (`/contact/` ➔ `/contact`).
* Validates URL characters (`a-z`, `0-9`, `-`, `/`) and prevents collisions with reserved system paths (`/admin`, `/api`, `/assets`, `/dist`).
* Supports toggling any route **Active / Inactive** (returning a custom `404` or maintenance page without deleting the underlying page).

#### 5.3 Zero-Downtime Resolution Pipeline
1. Incoming HTTP `GET` request arrives (e.g., `GET /category1/product1`).
2. Router normalizes the path and queries an **in-memory LRU/Hash Route Map** synchronized with the `routes` database table (sub-millisecond lookup).
3. If `route_type` is `redirect_301` or `redirect_302`, returns the redirect response immediately.
4. If `route_type` is `page`, resolves `pages.published_version_id` ➔ `compiled_artifact_path` and streams the pre-compiled static `index.html` with `ETag` and `Cache-Control` headers.

---

### Module 6: JSON Import & Export System

To ensure full data portability, offline editing, and seamless integration with external tools or AI workflows, MiniCMS supports three export/import granularities:

1. **Single Block Package (`<block-name>.block.json`):**
   * Exports the block's `fields` schema, Tailwind HTML template, custom CSS, and JS.
   * Can be shared across different MiniCMS websites or committed to a Git repository.
2. **Single Page Package (`<page-slug>.page.json`):**
   * Exports page metadata, SEO settings, ordered block instances, and field values.
   * **Self-Contained Bundle Option:** Optionally embeds the referenced master block templates inside the JSON export so the page can be imported into a fresh MiniCMS installation even if those blocks don't exist there yet.
3. **Full Site Archive (`minicms-backup-YYYY-MM-DD.json`):**
   * Exports all blocks, pages, version histories, and custom routing rules in a single portable JSON archive.
4. **Smart Import Wizard:**
   * Validates JSON syntax and `schemaVersion` before writing.
   * Detects ID or URL path collisions and lets the user choose between **Overwrite**, **Import as Duplicate (New ID)**, or **Skip**.

---

### Module 7: AI-Assisted Content & Layout Generation

Because every block and page is represented by a deterministic JSON schema with explicit `data-field` bindings, LLMs can act as first-class co-authors without breaking visual structure:

1. **AI Block Generator (Block Builder):**
   * User enters a natural language prompt (e.g., *"Create a 3-tier SaaS pricing section with a highlighted 'Most Popular' card and editable prices/features"*).
   * Backend/Client sends a Structured Output request enforcing `block.schema.json`.
   * AI returns valid Tailwind HTML with `data-field` attributes and matching `fields` definitions, immediately rendered in the Block Builder.
2. **AI Page Assembler (Page Builder):**
   * User describes the desired page (e.g., *"Build a product page for Product 1 in Category 1 targeting small businesses"*).
   * AI receives a lightweight catalog of available Block IDs and their `fields` schemas, selects the optimal sequence of blocks, and generates tailored copy for every `data-field` slot—creating a new draft version ready for human review.
3. **AI Copywriter & Translator:**
   * One-click actions on any page draft to **Rewrite Tone** (e.g., Professional, Playful, Concise), **Optimize for SEO**, or **Translate Entire Page** into another language by modifying only the `values` dictionary while keeping layout markup untouched.

---

## 4. Technical Architecture & Data Models

### 4.1 System Architecture Diagram
```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        ADMINISTRATION FRONTEND                          │
│  ┌──────────────────┐   ┌──────────────────┐   ┌─────────────────────┐  │
│  │  Block Builder   │   │   Page Builder   │   │   Router Manager    │  │
│  │ (Visual + Code)  │   │ (Stack + Fields) │   │ (/cat1/prod1 -> Pg) │  │
│  └────────┬─────────┘   └────────┬─────────┘   └──────────┬──────────┘  │
│           │                      │                        │             │
│           └──────────────────────┼────────────────────────┘             │
│                                  ▼                                      │
│                    JSON Import / Export & AI Modal                      │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ REST API (JSON)
                                   ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                           BACKEND CORE SERVER                           │
│  ┌──────────────────┐   ┌──────────────────┐   ┌─────────────────────┐  │
│  │   Database DB    │   │ Static Compiler  │   │   Custom Router     │  │
│  │ - blocks         │──▶│ - Hydrate fields │──▶│ - In-memory Map     │  │
│  │ - pages          │   │ - Scope CSS/JS   │   │ - 301/302 Redirects │  │
│  │ - page_versions  │   │ - Tailwind Build │   │ - Serves dist/*.html│  │
│  │ - routes         │   │ - Atomic Publish │   │                     │  │
│  └──────────────────┘   └──────────────────┘   └─────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Database Entity-Relationship Specification

* **`blocks`**: `id (PK)`, `name`, `category`, `fields_json`, `html_template`, `css_template`, `js_template`, `created_at`, `updated_at`
* **`pages`**: `id (PK)`, `title`, `current_draft_version_id (FK)`, `published_version_id (FK)`, `created_at`, `updated_at`
* **`page_versions`**: `id (PK)`, `page_id (FK)`, `version_number`, `label`, `seo_json`, `blocks_snapshot_json`, `compiled_artifact_path`, `created_by`, `created_at`
* **`routes`**: `id (PK)`, `path (UNIQUE)`, `page_id (FK)`, `route_type`, `redirect_target`, `is_active`, `updated_at`

---

## 5. Non-Functional Requirements & Security

* **Performance:** Public visitor requests are served directly from compiled static HTML/CSS/JS artifacts with zero database queries required per page view (sub-15ms TTFB).
* **Security:**
  * All HTML authored in the Block Builder or imported via JSON is sanitized before rendering in admin views to prevent stored XSS.
  * Admin routes (`/admin/*`) and write APIs (`/api/*`) are protected via session/JWT authentication.
  * AI API keys are stored strictly in server environment variables (or `sessionStorage` in frontend-only prototype mode) and never exposed in exported HTML/JSON files.
* **Extensibility:** Modular storage interface (`Store`) allows seamless progression from `localStorage` (Phase 1 MVP) to SQLite/PostgreSQL (Phase 2) without rewriting the visual builders.

---

## 6. Phased Delivery Milestones

1. **Phase 1 — Frontend MVP & JSON Portability (Current):**
   * Tailwind-based `block-builder.html` and `page-builder.html`.
   * Standardized `data-field` editable attributes.
   * Full `.json` export and import for individual blocks, pages, and site backups.
   * Local multi-page and version snapshot management in `localStorage`.
2. **Phase 2 — Backend Persistence, Versioning & Custom Router:**
   * REST API + SQLite/PostgreSQL database implementing `blocks`, `pages`, `page_versions`, and `routes`.
   * `router-manager.html` UI for mapping `/`, `/catalog`, `/category1/product1`, and `/contact`.
   * Immutable version history timeline and one-click rollback.
3. **Phase 3 — Static Compilation Engine & AI Co-Authoring:**
   * Server-side HTML hydration, scoped CSS, Tailwind CLI tree-shaking, and atomic publishing to `dist/`.
   * Integrated AI Block Generator, AI Page Assembler, and AI Translation workflows.
