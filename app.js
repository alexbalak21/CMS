/**
 * MiniCMS Phase 1 - shared core
 * Storage (localStorage) - data-field binding - hydration & sanitising - CSS scoping
 * page versions - router - JSON import/export - BYOK AI - small UI helpers.
 * Loaded by every admin page and by site.html.
 */
'use strict';

const KEYS = {
    BLOCKS: 'minicms_v2_blocks',
    PAGES: 'minicms_v2_pages',
    ROUTES: 'minicms_v2_routes',
    CURRENT: 'minicms_v2_current_page',
    LEGACY_BLOCKS: 'minicms_tailwind_blocks_library',
    AI: 'minicms_ai_cfg' // sessionStorage only
};
const SCHEMA_VERSION = '1.0';
const RESERVED_PATHS = ['/admin', '/api', '/assets', '/dist', '/static'];

const uid = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const now = () => new Date().toISOString();
const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'untitled';

// ============================================================================
// 1. STARTER BLOCKS (Tailwind, with data-field bindings)
// ============================================================================
const STARTER_BLOCKS = [
    {
        id: 'starter-hero', name: 'Hero Banner', category: 'Hero',
        html: `<section class="py-16 px-6 text-center bg-blue-600 text-white">
  <div class="max-w-4xl mx-auto py-6">
    <h1 data-field="headline" class="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">Welcome to Our Website</h1>
    <p data-field="subheadline" class="text-lg md:text-xl text-blue-100 mb-8 max-w-2xl mx-auto">Build modern, responsive pages without writing a single line of code.</p>
    <a data-field="ctaLabel" data-field-href="ctaUrl" href="#" class="inline-block bg-white text-blue-600 font-semibold px-6 py-3 rounded-lg shadow hover:bg-blue-50 transition">Get Started</a>
  </div>
</section>`
    },
    {
        id: 'starter-features', name: '3-Column Feature Cards', category: 'Features',
        html: `<section class="py-16 px-6 bg-white">
  <div class="max-w-6xl mx-auto">
    <h2 data-field="title" class="text-3xl font-bold text-center text-slate-900 mb-12">Our Key Features</h2>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div class="bg-white rounded-xl shadow-md overflow-hidden border border-slate-100">
        <img data-field-src="feature1Image" src="https://placehold.co/600x400?text=Feature+1" class="w-full h-48 object-cover" alt="Feature 1">
        <div class="p-6">
          <h3 data-field="feature1Title" class="text-xl font-bold text-slate-800 mb-2">Fast &amp; Simple</h3>
          <p data-field="feature1Text" class="text-slate-600 text-sm leading-relaxed">Assemble reusable sections in clicks and publish right away.</p>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-md overflow-hidden border border-slate-100">
        <img data-field-src="feature2Image" src="https://placehold.co/600x400?text=Feature+2" class="w-full h-48 object-cover" alt="Feature 2">
        <div class="p-6">
          <h3 data-field="feature2Title" class="text-xl font-bold text-slate-800 mb-2">100% Responsive</h3>
          <p data-field="feature2Text" class="text-slate-600 text-sm leading-relaxed">Pages adapt across mobile, tablet, and desktop screens.</p>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-md overflow-hidden border border-slate-100">
        <img data-field-src="feature3Image" src="https://placehold.co/600x400?text=Feature+3" class="w-full h-48 object-cover" alt="Feature 3">
        <div class="p-6">
          <h3 data-field="feature3Title" class="text-xl font-bold text-slate-800 mb-2">Clean Export</h3>
          <p data-field="feature3Text" class="text-slate-600 text-sm leading-relaxed">Download standalone HTML5 files powered by Tailwind CSS.</p>
        </div>
      </div>
    </div>
  </div>
</section>`
    },
    {
        id: 'starter-cta', name: 'Call-to-Action Section', category: 'CTA',
        html: `<section class="py-12 px-6 bg-slate-900 text-white">
  <div class="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
    <div>
      <h3 data-field="title" class="text-2xl font-bold mb-1">Ready to launch your project?</h3>
      <p data-field="text" class="text-slate-400">Contact our team today for a personalized walkthrough.</p>
    </div>
    <a data-field="buttonLabel" data-field-href="buttonUrl" href="/contact" class="bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold px-6 py-3 rounded-lg transition whitespace-nowrap">Contact Us</a>
  </div>
</section>`
    }
];

// ============================================================================
// 2. CORE: field binding, hydration, sanitising, CSS scoping, rendering
// ============================================================================
const Core = {
    humanize: (k) => k.replace(/([A-Z])/g, ' $1').replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase()).trim(),

    parse: (html) => new DOMParser().parseFromString('<body>' + (html || '') + '</body>', 'text/html'),

    /** Find every data-field / data-field-href / data-field-src and build the fields[] schema. */
    discoverFields(html, prev = []) {
        const doc = this.parse(html);
        const fields = [];
        const seen = new Set();
        const add = (key, type, def) => {
            if (!key || seen.has(key)) return;
            seen.add(key);
            const old = prev.find((f) => f.key === key);
            fields.push({ key, label: (old && old.label) || this.humanize(key), type, default: def });
        };
        doc.body.querySelectorAll('[data-field],[data-field-href],[data-field-src]').forEach((el) => {
            const k = el.getAttribute('data-field');
            const h = el.getAttribute('data-field-href');
            const s = el.getAttribute('data-field-src');
            if (k) {
                if (el.tagName === 'IMG') add(k, 'image', el.getAttribute('src') || '');
                else add(k, el.tagName === 'P' ? 'textarea' : 'text', el.textContent.trim());
            }
            if (h) add(h, 'url', el.getAttribute('href') || '#');
            if (s) add(s, 'image', el.getAttribute('src') || '');
        });
        return fields;
    },

    /** Give every unbound heading/paragraph/link/button/image a field key. Existing bindings are untouched. */
    autoBind(html, seedHtml) {
        const used = new Set();
        const attrs = ['data-field', 'data-field-href', 'data-field-src'];
        this.parse(seedHtml !== undefined ? seedHtml : html).body.querySelectorAll('*').forEach((el) =>
            attrs.forEach((a) => el.hasAttribute(a) && used.add(el.getAttribute(a))));
        const counters = {};
        const next = (base) => {
            let k;
            do { counters[base] = (counters[base] || 0) + 1; k = base + counters[base]; } while (used.has(k));
            used.add(k);
            return k;
        };
        const doc = this.parse(html);
        doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,button,img').forEach((el) => {
            if (attrs.some((a) => el.hasAttribute(a))) return;
            if (el.tagName === 'IMG') return el.setAttribute('data-field-src', next('image'));
            if (!el.textContent.trim()) return;
            if (/^H[1-6]$/.test(el.tagName)) el.setAttribute('data-field', next('heading'));
            else if (el.tagName === 'P') el.setAttribute('data-field', next('text'));
            else {
                const k = next(el.tagName === 'A' ? 'link' : 'button');
                el.setAttribute('data-field', k);
                if (el.tagName === 'A') el.setAttribute('data-field-href', next(k + 'Url'));
            }
        });
        return doc.body.innerHTML;
    },

    /** Remove scripts, inline handlers and javascript: URLs. Used for every preview, render and export. */
    sanitize(root) {
        root.querySelectorAll('script,object,embed,base,meta').forEach((e) => e.remove());
        root.querySelectorAll('*').forEach((el) => {
            [...el.attributes].forEach((a) => {
                const n = a.name.toLowerCase();
                const v = a.value.replace(/[\u0000-\u0020]/g, '').toLowerCase();
                if (n.startsWith('on') || n === 'srcdoc') el.removeAttribute(a.name);
                else if (['href', 'src', 'action', 'formaction', 'xlink:href'].includes(n) && /^(javascript|vbscript|data:text\/html)/.test(v)) el.removeAttribute(a.name);
            });
        });
    },

    /** Inject instance values into the template. Text goes in via textContent, so it can never inject markup. */
    hydrate(html, values = {}, strip = false) {
        const doc = this.parse(html);
        doc.body.querySelectorAll('[data-field],[data-field-href],[data-field-src]').forEach((el) => {
            const k = el.getAttribute('data-field');
            const h = el.getAttribute('data-field-href');
            const s = el.getAttribute('data-field-src');
            if (k && k in values) {
                if (el.tagName === 'IMG') el.setAttribute('src', values[k]);
                else el.textContent = values[k];
            }
            if (h && h in values) el.setAttribute('href', values[h]);
            if (s && s in values) el.setAttribute('src', values[s]);
            if (strip) ['data-field', 'data-field-href', 'data-field-src'].forEach((a) => el.removeAttribute(a));
        });
        this.sanitize(doc.body);
        return doc.body.innerHTML;
    },

    /** Prefix every selector with a scope so block CSS cannot leak into other blocks or the admin UI. */
    scopeCss(css, scope) {
        css = (css || '').replace(/\/\*[\s\S]*?\*\//g, '');
        let out = '';
        let i = 0;
        while (i < css.length) {
            const open = css.indexOf('{', i);
            if (open < 0) break;
            const prelude = css.slice(i, open).trim();
            let depth = 1;
            let j = open + 1;
            while (j < css.length && depth > 0) {
                if (css[j] === '{') depth++;
                else if (css[j] === '}') depth--;
                j++;
            }
            const body = css.slice(open + 1, j - 1);
            if (/^@(media|supports|container|layer)/i.test(prelude)) out += `${prelude}{${this.scopeCss(body, scope)}}\n`;
            else if (prelude.startsWith('@')) out += `${prelude}{${body}}\n`;
            else out += prelude.split(',').map((s) => (/^(:root|html|body)$/i.test(s.trim()) ? scope : `${scope} ${s.trim()}`)).join(', ') + `{${body}}\n`;
            i = j;
        }
        return out;
    },

    normalizeBlock(b) {
        const t = b.template || {};
        const html = t.html !== undefined ? t.html : (b.html || '');
        return {
            id: b.id || uid('blk'),
            name: b.name || 'Untitled Block',
            category: b.category || 'General',
            tags: Array.isArray(b.tags) ? b.tags : [],
            html,
            css: (t.css !== undefined ? t.css : b.css) || '',
            js: (t.js !== undefined ? t.js : b.js) || '',
            fields: this.discoverFields(html, b.fields || []),
            updatedAt: b.updatedAt || now()
        };
    },

    /** One block instance -> wrapped, hydrated HTML plus scoped CSS and scoped JS. */
    renderInstance(inst, block, strip = false) {
        if (!block) {
            return { html: `<div class="p-6 bg-red-50 text-red-700 text-sm">Missing block: ${esc(inst.blockName || inst.blockId)}</div>`, css: '', js: '' };
        }
        const sel = `[data-cms-block="${inst.instanceId}"]`;
        return {
            html: `<div data-cms-block="${esc(inst.instanceId)}">${this.hydrate(block.html, inst.values || {}, strip)}</div>`,
            css: this.scopeCss((block.css || '') + '\n' + (inst.customCss || ''), sel),
            js: block.js ? `(function(root){\n${block.js}\n})(document.querySelector('${sel}'));` : ''
        };
    },

    renderPage(instances, blockMap, strip = false) {
        const parts = instances.map((i) => this.renderInstance(i, blockMap.get(i.blockId), strip));
        return { html: parts.map((p) => p.html).join('\n'), css: parts.map((p) => p.css).join('\n'), js: parts.map((p) => p.js).filter(Boolean).join('\n') };
    },

    /** Standalone HTML document (Tailwind via CDN until the Phase 3 compiler exists). */
    buildDocument({ title, seo = {}, blocks }, library) {
        const r = this.renderPage(blocks, new Map(library.map((b) => [b.id, b])), true);
        const t = esc(seo.metaTitle || title || 'Untitled');
        const meta = [
            seo.metaDescription && `<meta name="description" content="${esc(seo.metaDescription)}">`,
            `<meta property="og:title" content="${t}">`,
            seo.metaDescription && `<meta property="og:description" content="${esc(seo.metaDescription)}">`,
            seo.ogImage && `<meta property="og:image" content="${esc(seo.ogImage)}">`
        ].filter(Boolean).join('\n    ');
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${t}</title>
    ${meta}
    <script src="https://cdn.tailwindcss.com"></script>
    ${r.css.trim() ? `<style>\n${r.css}</style>` : ''}
</head>
<body>
${r.html}
${r.js ? `<script>\n${r.js}\n</script>` : ''}
</body>
</html>`;
    }
};

// ============================================================================
// 3. STORE (localStorage). Swap this object for a REST client in Phase 2.
// ============================================================================
const Store = {
    _get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } },
    _set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },

    init() {
        if (localStorage.getItem(KEYS.BLOCKS) === null) {
            const legacy = this._get(KEYS.LEGACY_BLOCKS, null);
            const seed = legacy && legacy.length
                ? legacy.map((b) => Core.normalizeBlock({ ...b, html: Core.autoBind(b.html || ''), category: 'General' })) // old blocks had no bindings
                : STARTER_BLOCKS.map((b) => Core.normalizeBlock(b));
            this._set(KEYS.BLOCKS, seed);
        }
    },

    getBlocks() { return this._get(KEYS.BLOCKS, []); },
    getBlock(id) { return this.getBlocks().find((b) => b.id === id); },
    saveBlock(block) {
        const list = this.getBlocks();
        block.updatedAt = now();
        const i = list.findIndex((b) => b.id === block.id);
        if (i >= 0) list[i] = block; else list.push(block);
        this._set(KEYS.BLOCKS, list);
    },
    deleteBlock(id) { this._set(KEYS.BLOCKS, this.getBlocks().filter((b) => b.id !== id)); },

    getPages() { return this._get(KEYS.PAGES, []); },
    getPage(id) { return this.getPages().find((p) => p.id === id); },
    savePage(page) {
        const list = this.getPages();
        const i = list.findIndex((p) => p.id === page.id);
        if (i >= 0) list[i] = page; else list.push(page);
        this._set(KEYS.PAGES, list);
    },
    deletePage(id) {
        this._set(KEYS.PAGES, this.getPages().filter((p) => p.id !== id));
        this.saveRoutes(this.getRoutes().filter((r) => r.pageId !== id));
    },
    currentPageId() { return localStorage.getItem(KEYS.CURRENT); },
    setCurrentPage(id) { localStorage.setItem(KEYS.CURRENT, id); },

    getRoutes() { return this._get(KEYS.ROUTES, []); },
    saveRoutes(r) { this._set(KEYS.ROUTES, r); }
};
Store.init();

// ============================================================================
// 4. PAGES: drafts and immutable version snapshots
// ============================================================================
const Pages = {
    blank(title = 'Untitled Page') {
        return { id: uid('pg'), title, seo: { metaTitle: '', metaDescription: '', ogImage: '' }, blocks: [], versions: [], publishedVersion: null, createdAt: now(), updatedAt: now() };
    },
    newInstance(block) {
        return {
            instanceId: uid('inst'), blockId: block.id, blockName: block.name,
            values: Object.fromEntries(block.fields.map((f) => [f.key, f.default])), customCss: ''
        };
    },
    snapshot(page) { return { seo: clone(page.seo), blocks: clone(page.blocks) }; },
    latest(page) { return page.versions[page.versions.length - 1]; },
    isDirty(page) {
        const v = this.latest(page);
        if (!v) return page.blocks.length > 0;
        return JSON.stringify(this.snapshot(page)) !== JSON.stringify({ seo: v.seo, blocks: v.blocks });
    },
    /** Freeze the current draft as immutable version vN+1. */
    commit(page, label, by = 'user') {
        const number = (this.latest(page)?.number || 0) + 1;
        page.versions.push({ number, label: label || `Version ${number}`, createdBy: by, createdAt: now(), ...this.snapshot(page) });
        return number;
    },
    /** Non-destructive rollback: clone vK into a new version and make it the draft. */
    restore(page, number) {
        const v = page.versions.find((x) => x.number === number);
        if (!v) return null;
        page.seo = clone(v.seo);
        page.blocks = clone(v.blocks);
        return this.commit(page, `Restored from v${number}`, 'rollback');
    }
};

// ============================================================================
// 5. ROUTER: path rules and resolution (same rules the Phase 2 backend will use)
// ============================================================================
const Router = {
    normalize(p) {
        p = String(p || '').trim().toLowerCase();
        if (!p.startsWith('/')) p = '/' + p;
        p = p.replace(/\/{2,}/g, '/');
        if (p.length > 1) p = p.replace(/\/+$/, '');
        return p;
    },
    validate(raw) {
        if (/\.\.|\/\//.test(String(raw))) return { error: 'Path contains ".." or "//".' };
        const path = this.normalize(raw);
        if (!/^\/([a-z0-9-]+(\/[a-z0-9-]+)*)?$/.test(path)) return { error: 'Use only a-z, 0-9, "-" and "/".' };
        if (RESERVED_PATHS.some((r) => path === r || path.startsWith(r + '/'))) return { error: `"${path}" is a reserved system path.` };
        return { path };
    },
    validTarget: (t) => /^(https?:\/\/\S+|\/[a-z0-9\-\/]*)$/i.test(String(t || '').trim()),
    pageRoutes: (pageId) => Store.getRoutes().filter((r) => r.pageId === pageId && r.type === 'page'),

    add({ path, type = 'page', pageId = null, target = '' }) {
        const v = this.validate(path);
        if (v.error) return v;
        const routes = Store.getRoutes();
        if (routes.some((r) => r.path === v.path)) return { error: `A route for ${v.path} already exists.` };
        if (type === 'page' && !Store.getPage(pageId)) return { error: 'Choose a page for this route.' };
        if (type !== 'page' && !this.validTarget(target)) return { error: 'Redirect target must start with "/" or "http(s)://".' };
        const route = { id: uid('rt'), path: v.path, type, pageId: type === 'page' ? pageId : null, target: type === 'page' ? '' : target.trim(), active: true };
        routes.push(route);
        Store.saveRoutes(routes);
        return { route };
    },

    /** -> {status:404} | {status:301|302, location} | {status:200, page, version, route} */
    resolve(raw) {
        const v = this.validate(raw);
        if (v.error) return { status: 404 };
        const route = Store.getRoutes().find((r) => r.path === v.path && r.active);
        if (!route) return { status: 404 };
        if (route.type !== 'page') return { status: route.type === 'redirect_302' ? 302 : 301, location: route.target };
        const page = Store.getPage(route.pageId);
        const version = page && page.versions.find((x) => x.number === page.publishedVersion);
        return version ? { status: 200, page, version, route } : { status: 404 };
    }
};

// ============================================================================
// 6. UI helpers (toast + dialog) injected from JS so every page shares them
// ============================================================================
const Ui = {
    toast(msg, kind = 'info') {
        const el = document.createElement('div');
        el.className = `fixed bottom-4 right-4 z-[70] px-4 py-2 rounded shadow-lg text-sm text-white ${kind === 'error' ? 'bg-red-600' : kind === 'ok' ? 'bg-emerald-600' : 'bg-slate-800'}`;
        el.textContent = msg;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), kind === 'error' ? 6000 : 3000);
    },
    /** Resolves {value, data}; data holds every [name] control in the dialog. value is null if dismissed. */
    dialog({ title, html = '', actions = [{ label: 'OK', value: 'ok', primary: true }] }) {
        return new Promise((resolve) => {
            const wrap = document.createElement('div');
            wrap.className = 'fixed inset-0 z-[60] flex items-center justify-center p-4';
            wrap.innerHTML = `<div class="absolute inset-0 bg-slate-900/50"></div>
              <div class="relative bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col">
                <div class="px-5 py-3 border-b border-slate-200 font-bold text-slate-800">${esc(title)}</div>
                <div class="p-5 overflow-y-auto text-sm text-slate-700">${html}</div>
                <div class="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 rounded-b-lg">
                  ${actions.map((a, i) => `<button type="button" data-i="${i}" class="px-3 py-1.5 text-xs font-semibold rounded ${a.primary ? 'bg-blue-600 text-white hover:bg-blue-500' : 'bg-white border border-slate-300 text-slate-600 hover:bg-slate-50'}">${esc(a.label)}</button>`).join('')}
                </div></div>`;
            document.body.appendChild(wrap);
            const close = (value) => {
                const data = {};
                wrap.querySelectorAll('[name]').forEach((el) => { data[el.name] = el.type === 'checkbox' ? el.checked : el.value; });
                wrap.remove();
                resolve({ value, data });
            };
            wrap.querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => close(actions[+b.dataset.i].value)));
            wrap.firstElementChild.addEventListener('click', () => close(null));
            const first = wrap.querySelector('[name]');
            if (first) first.focus();
        });
    },
    field: (name, label, value = '', ph = '') =>
        `<label class="block text-xs font-bold text-slate-700 mb-1">${esc(label)}</label><input name="${name}" value="${esc(value)}" placeholder="${esc(ph)}" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm mb-3">`,
    confirm: async (title, message, yes = 'Delete') =>
        (await Ui.dialog({ title, html: `<p>${esc(message)}</p>`, actions: [{ label: 'Cancel', value: null }, { label: yes, value: 'yes', primary: true }] })).value === 'yes'
};

// ============================================================================
// 7. JSON IMPORT / EXPORT
// ============================================================================
const IO = {
    download(filename, text, mime = 'application/json') {
        const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    exportBlock(b) {
        return { schemaVersion: SCHEMA_VERSION, type: 'block', id: b.id, name: b.name, category: b.category, tags: b.tags || [], fields: b.fields, template: { html: b.html, css: b.css || '', js: b.js || '' }, updatedAt: b.updatedAt || now() };
    },
    exportPage(page, bundle) {
        const route = Router.pageRoutes(page.id)[0];
        const out = { schemaVersion: SCHEMA_VERSION, type: 'page', id: page.id, title: page.title, suggestedRoute: route ? route.path : null, seo: page.seo, blocks: page.blocks, bundledBlocks: [] };
        if (bundle) {
            const ids = new Set(page.blocks.map((i) => i.blockId));
            out.bundledBlocks = Store.getBlocks().filter((b) => ids.has(b.id)).map((b) => this.exportBlock(b));
        }
        return out;
    },
    exportSite() {
        return { schemaVersion: SCHEMA_VERSION, type: 'site', exportedAt: now(), blocks: Store.getBlocks().map((b) => this.exportBlock(b)), pages: Store.getPages(), routes: Store.getRoutes() };
    },
    pickFile() {
        return new Promise((resolve) => {
            const input = document.createElement('input');
            input.type = 'file'; input.accept = '.json,application/json';
            input.onchange = () => (input.files[0] ? input.files[0].text().then(resolve) : resolve(null));
            input.click();
        });
    },
    /** Validate, resolve ID/path collisions (overwrite / duplicate / skip) and write. Returns a summary string. */
    async import(text) {
        let d;
        try { d = JSON.parse(text); } catch (e) { throw new Error('This file is not valid JSON.'); }
        if (!d || typeof d !== 'object' || !['block', 'page', 'site'].includes(d.type)) throw new Error('Unrecognised file: "type" must be block, page or site.');
        if (!String(d.schemaVersion || '').startsWith('1.')) throw new Error('Unsupported schemaVersion: ' + d.schemaVersion);

        let strategy = null;
        const ask = async (what) => {
            if (strategy) return strategy;
            const r = await Ui.dialog({
                title: 'Import conflict',
                html: `<p>${esc(what)} already exists. Choose what to do with every conflicting item in this file.</p>`,
                actions: [{ label: 'Skip', value: 'skip' }, { label: 'Import as duplicate', value: 'duplicate' }, { label: 'Overwrite', value: 'overwrite', primary: true }]
            });
            strategy = r.value || 'skip';
            return strategy;
        };
        const log = { blocks: 0, pages: 0, routes: 0, skipped: 0 };
        const blockMap = {};
        const pageMap = {};

        const importBlock = async (raw) => {
            const b = Core.normalizeBlock(raw);
            if (!b.html) throw new Error(`Block "${b.name}" has no template.html.`);
            if (Store.getBlock(b.id)) {
                const s = await ask(`Block "${b.name}"`);
                if (s === 'skip') { log.skipped++; return; }
                if (s === 'duplicate') { const nid = uid('blk'); blockMap[b.id] = nid; b.id = nid; b.name += ' (copy)'; }
            }
            Store.saveBlock(b);
            log.blocks++;
        };
        const remap = (list) => (list || []).map((i) => ({ instanceId: i.instanceId || uid('inst'), blockId: blockMap[i.blockId] || i.blockId, blockName: i.blockName || '', values: i.values || {}, customCss: i.customCss || '' }));
        const importPage = async (raw) => {
            const page = { ...Pages.blank(raw.title || 'Imported Page'), id: raw.id || uid('pg'), seo: { metaTitle: '', metaDescription: '', ogImage: '', ...(raw.seo || {}) }, blocks: remap(raw.blocks) };
            if (Store.getPage(page.id)) {
                const s = await ask(`Page "${page.title}"`);
                if (s === 'skip') { log.skipped++; return; }
                if (s === 'duplicate') { pageMap[page.id] = uid('pg'); page.id = pageMap[page.id]; page.title += ' (copy)'; }
            }
            if (Array.isArray(raw.versions) && raw.versions.length) {
                page.versions = raw.versions.map((v) => ({ ...v, blocks: remap(v.blocks) }));
                page.publishedVersion = raw.publishedVersion ?? null;
            } else {
                Pages.commit(page, 'Imported', 'import');
            }
            Store.savePage(page);
            log.pages++;
            if (raw.suggestedRoute && page.versions.length && Router.add({ path: raw.suggestedRoute, type: 'page', pageId: page.id }).route) log.routes++; // collisions are ignored
        };

        if (d.type === 'block') await importBlock(d);
        else if (d.type === 'page') {
            for (const b of d.bundledBlocks || []) await importBlock(b);
            await importPage(d);
        } else {
            for (const b of d.blocks || []) await importBlock(b);
            for (const p of d.pages || []) await importPage(p);
            const routes = Store.getRoutes();
            for (const r of d.routes || []) {
                const v = Router.validate(r.path);
                if (v.error) { log.skipped++; continue; }
                const route = { id: uid('rt'), path: v.path, type: r.type || 'page', pageId: pageMap[r.pageId] || r.pageId || null, target: r.target || '', active: r.active !== false };
                const i = routes.findIndex((x) => x.path === v.path);
                if (i >= 0) { if ((await ask(`Route ${v.path}`)) === 'overwrite') routes[i] = route; else { log.skipped++; continue; } } else routes.push(route);
                log.routes++;
            }
            Store.saveRoutes(routes);
        }
        return `Imported ${log.blocks} block(s), ${log.pages} page(s), ${log.routes} route(s)` + (log.skipped ? `; skipped ${log.skipped}.` : '.');
    },
    async importFromPicker() {
        const text = await this.pickFile();
        if (text === null) return false;
        try { Ui.toast(await this.import(text), 'ok'); return true; } catch (e) { Ui.toast(e.message, 'error'); return false; }
    }
};

// ============================================================================
// 8. AI (bring your own key; key lives in sessionStorage only)
// ============================================================================
const AI = {
    cfg() { try { return JSON.parse(sessionStorage.getItem(KEYS.AI)) || {}; } catch (e) { return {}; } },
    async configure() {
        const c = this.cfg();
        const r = await Ui.dialog({
            title: 'AI settings',
            html: `<p class="text-xs text-slate-500 mb-3">Your key stays in this browser tab (sessionStorage) and is never written to exports. Requests go directly from your browser to the provider.</p>
              <label class="block text-xs font-bold mb-1">Provider</label>
              <select name="provider" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm mb-3 bg-white"><option value="anthropic" ${c.provider !== 'openai' ? 'selected' : ''}>Anthropic</option><option value="openai" ${c.provider === 'openai' ? 'selected' : ''}>OpenAI-compatible</option></select>
              ${Ui.field('key', 'API key', c.key || '')}
              ${Ui.field('model', 'Model', c.model || '', 'e.g. claude-sonnet-4-6 or gpt-4o-mini')}
              ${Ui.field('baseUrl', 'Base URL (OpenAI-compatible only)', c.baseUrl || 'https://api.openai.com/v1')}`,
            actions: [{ label: 'Cancel', value: null }, { label: 'Save', value: 'save', primary: true }]
        });
        if (r.value !== 'save' || !r.data.key.trim() || !r.data.model.trim()) return null;
        sessionStorage.setItem(KEYS.AI, JSON.stringify(r.data));
        return r.data;
    },
    extractJson(text) {
        const a = text.indexOf('{'), b = text.lastIndexOf('}');
        if (a < 0 || b < a) throw new Error('The AI did not return JSON.');
        return JSON.parse(text.slice(a, b + 1));
    },
    async ask(system, user) {
        let c = this.cfg();
        if (!c.key) { c = await this.configure(); if (!c) throw new Error('AI is not configured.'); }
        let res, text;
        if (c.provider === 'openai') {
            res = await fetch(c.baseUrl.replace(/\/$/, '') + '/chat/completions', {
                method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.key },
                body: JSON.stringify({ model: c.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] })
            });
        } else {
            res = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
                body: JSON.stringify({ model: c.model, max_tokens: 4096, system, messages: [{ role: 'user', content: user }] })
            });
        }
        const data = await res.json();
        if (!res.ok) throw new Error((data.error && (data.error.message || data.error)) || 'AI request failed (' + res.status + ').');
        text = c.provider === 'openai' ? data.choices[0].message.content : data.content.map((p) => p.text || '').join('');
        return this.extractJson(text);
    }
};
