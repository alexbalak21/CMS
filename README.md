# MiniCMS - Phase 1

A frontend-only CMS prototype: build reusable **blocks**, assemble **pages** from them, keep **versions**, map **URLs**, and move everything in and out as **JSON**. Built with HTML, Tailwind CSS (CDN), vanilla JS and `localStorage`. No build step.

Phase 1 follows `plan.md`. Phase 2 (Flask + MySQL, see `prompt_python.md`) replaces the `Store` object in `app.js` with a REST client; the builders don't change.

## Run it

Serve the folder rather than double-clicking the files. Some browsers (notably Firefox) give each `file://` page its own storage, so the Block Builder and Page Builder would not see each other's data.

```bash
python3 -m http.server 8000     # then open http://localhost:8000/block-builder.html
```

## How it fits together

| Concept | What it is |
| --- | --- |
| **Block** | Tailwind HTML + optional scoped CSS/JS. Editable parts are marked with `data-field="key"` (text), `data-field-href="key"` (link URL) and `data-field-src="key"` (image URL). The `fields` schema is discovered from those attributes automatically. |
| **Instance** | A block placed on a page: `{ instanceId, blockId, values, customCss }`. Editing an instance never changes the master block. |
| **Page** | Title, SEO, an ordered list of instances (the working **draft**), and immutable **versions**. |
| **Version** | A frozen copy of the draft. Rolling back clones an old version into a *new* one, so history is never lost. |
| **Publish** | Moves the live pointer to one version. Only the published version is served by routes. |
| **Route** | `/path` mapped to a page, or a 301/302 redirect. Rules: lowercase `a-z 0-9 -` and `/`, no trailing slash, reserved prefixes blocked. |

## Pages

- **`block-builder.html`** - live preview (desktop/tablet/mobile), drag-and-drop canvas, code mode, field-key editing in the inspector, **Auto-bind fields**, searchable library with duplicate, block JSON import/export, **AI block generator**.
- **`page-builder.html`** - multiple pages, SEO fields, add/reorder/duplicate/remove blocks, per-instance content and CSS, **Checkpoint**, **History** (preview, restore, publish), publish with URL, page JSON export (optionally bundling its blocks), HTML export, **AI page assistant** (build from a brief, or rewrite/translate).
- **`router-manager.html`** - add, rename, redirect, deactivate and delete routes; renaming a live route can auto-create a 301 from the old path; whole-site backup and import.
- **`site.html?path=/your/path`** - resolves a path against the *published* versions, following redirects and returning a 404 for unknown or inactive routes. This is the Phase 1 stand-in for the server router. Block JavaScript is not run here (it is included in exported HTML only).

## JSON files

`*.block.json`, `*.page.json` and `minicms-backup-YYYY-MM-DD.json` all carry `schemaVersion` and `type`. The import wizard validates both, then asks once how to treat conflicting IDs or paths: overwrite, import as duplicate (new ID, references remapped), or skip. Exports never contain your AI key.

## AI (bring your own key)

Click **AI**, then **AI settings**: choose Anthropic or an OpenAI-compatible endpoint and enter a key and model name. The key is kept in `sessionStorage` (cleared when the tab closes) and requests go straight from your browser to the provider. AI output is validated before use: unknown block IDs and field keys are dropped, URL and image fields are never rewritten by the copy assistant, and every AI change is saved as its own version so it can be undone.

## Security notes

All previews, renders and exports pass through a sanitiser that removes `<script>`, inline `on*` handlers and `javascript:` URLs, and field values are inserted as plain text. Block CSS is scoped per instance so it cannot leak across blocks or into the admin UI. A client-side sanitiser is a convenience, not a security boundary: Phase 2 must repeat sanitising on the server (`nh3`) before publishing.

## Known limits (by design, for later phases)

- Exported HTML loads Tailwind from the CDN; tree-shaken CSS needs the Phase 3 compiler.
- `localStorage` is roughly 5 MB per origin; don't embed large base64 images.
- Visual mode inserts new elements at the end of the canvas; reorder in Code mode.
- Block JavaScript has no editor in the UI yet; it is preserved on import/export and wrapped in a scoped IIFE.

## Files

```
block-builder.html / .js    router-manager.html / .js
page-builder.html  / .js    site.html
app.js      shared core: Store, Core (fields, hydrate, sanitise, scope CSS), Pages, Router, IO, AI, Ui
styles.css  admin layout
description.md, plan.md, prompt_python.md   specs for the full system
```
