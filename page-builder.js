/** MiniCMS Phase 1 - Page Builder */
document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    let page = null;
    let previewNumber = null; // null = working draft
    let editingIndex = null;

    // ---- page lifecycle ---------------------------------------------------
    function persist() { page.updatedAt = now(); Store.savePage(page); }
    function loadPage(id) {
        page = Store.getPage(id) || Store.getPages()[0];
        if (!page) { page = Pages.blank('Home'); Store.savePage(page); }
        Store.setCurrentPage(page.id);
        previewNumber = null;
        $('page-title-input').value = page.title;
        $('seo-title').value = page.seo.metaTitle || '';
        $('seo-desc').value = page.seo.metaDescription || '';
        $('seo-og').value = page.seo.ogImage || '';
        renderAll();
    }
    /** Every change to the draft goes through here so persistence and rendering never drift apart. */
    function mutate(fn) { previewNumber = null; fn(); persist(); renderStack(); renderPreview(); renderStatus(); }
    function renderAll() { renderPageSelect(); renderAvailable(); renderStack(); renderPreview(); renderStatus(); }

    function renderPageSelect() {
        $('page-select').innerHTML = Store.getPages().map((p) => `<option value="${esc(p.id)}" ${p.id === page.id ? 'selected' : ''}>${esc(p.title)}</option>`).join('');
    }
    function renderStatus() {
        const latest = Pages.latest(page);
        const pub = page.publishedVersion ? `published v${page.publishedVersion}` : 'not published';
        const state = Pages.isDirty(page) ? '<span class="text-amber-600 font-semibold">unsaved changes since last checkpoint</span>' : 'matches latest checkpoint';
        $('version-status').innerHTML = `<div class="font-semibold text-slate-800">Draft${latest ? ' · latest v' + latest.number : ''} · ${pub}</div><div>${state}</div>`;
    }

    // ---- library & stack --------------------------------------------------
    function renderAvailable() {
        const blocks = Store.getBlocks();
        $('pb-available-blocks').innerHTML = blocks.length ? blocks.map((b) => `
            <button data-id="${esc(b.id)}" class="border border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white text-xs font-medium px-3 py-1.5 rounded transition" title="${esc(b.category)}">
                <i class="bi bi-plus-circle mr-1"></i>${esc(b.name)}</button>`).join('')
            : '<p class="text-xs text-slate-400">The library is empty. Create blocks in the Block Builder first.</p>';
    }
    $('pb-available-blocks').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-id]');
        const block = btn && Store.getBlock(btn.dataset.id);
        if (block) mutate(() => page.blocks.push(Pages.newInstance(block)));
    });

    function renderStack() {
        const list = page.blocks;
        if (!list.length) {
            $('pb-page-stack').innerHTML = '<div class="bg-slate-50 border border-slate-200 rounded p-4 text-center text-slate-400 text-xs">Your page is empty. Add a block from the library above.</div>';
            return;
        }
        $('pb-page-stack').innerHTML = list.map((inst, i) => {
            const missing = !Store.getBlock(inst.blockId);
            const btn = (act, icon, title, cls, dis) => `<button data-act="${act}" data-i="${i}" ${dis ? 'disabled' : ''} title="${title}" class="border bg-white px-2 py-1 rounded text-xs disabled:opacity-40 ${cls}"><i class="bi bi-${icon}"></i></button>`;
            return `<div class="page-stack-item" data-index="${i}">
                <div class="flex items-center gap-2 min-w-0"><i class="bi bi-grip-vertical text-slate-400 grip"></i>
                    <span class="font-semibold text-sm truncate ${missing ? 'text-red-600' : 'text-slate-800'}">${esc(inst.blockName || inst.blockId)}${missing ? ' (missing)' : ''}</span></div>
                <div class="flex items-center gap-1 shrink-0">
                    ${btn('up', 'arrow-up', 'Move up', 'border-slate-300 text-slate-600 hover:bg-slate-100', i === 0)}
                    ${btn('down', 'arrow-down', 'Move down', 'border-slate-300 text-slate-600 hover:bg-slate-100', i === list.length - 1)}
                    ${btn('edit', 'pencil', 'Edit content', 'border-blue-300 text-blue-600 hover:bg-blue-50', false)}
                    ${btn('dup', 'copy', 'Duplicate', 'border-slate-300 text-slate-600 hover:bg-slate-100', false)}
                    ${btn('del', 'x-lg', 'Remove', 'border-red-300 text-red-600 hover:bg-red-50', false)}
                </div></div>`;
        }).join('');
    }
    $('pb-page-stack').addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const i = +btn.dataset.i;
        const act = btn.dataset.act;
        if (act === 'edit') return openEditor(i);
        mutate(() => {
            if (act === 'up' || act === 'down') {
                const j = i + (act === 'up' ? -1 : 1);
                [page.blocks[i], page.blocks[j]] = [page.blocks[j], page.blocks[i]];
            }
            if (act === 'dup') page.blocks.splice(i + 1, 0, { ...clone(page.blocks[i]), instanceId: uid('inst') });
            if (act === 'del') page.blocks.splice(i, 1);
        });
    });
    new Sortable($('pb-page-stack'), {
        animation: 150, handle: '.grip',
        onEnd: (evt) => { if (evt.oldIndex !== evt.newIndex) mutate(() => { const [m] = page.blocks.splice(evt.oldIndex, 1); page.blocks.splice(evt.newIndex, 0, m); }); }
    });
    $('btn-clear-page').addEventListener('click', async () => {
        if (page.blocks.length && await Ui.confirm('Remove all blocks', 'Remove every block from the draft? Checkpoints are not affected.', 'Remove all')) mutate(() => { page.blocks = []; });
    });

    // ---- preview ----------------------------------------------------------
    function shownModel() {
        const v = previewNumber != null ? page.versions.find((x) => x.number === previewNumber) : null;
        return { title: page.title, seo: v ? v.seo : page.seo, blocks: v ? v.blocks : page.blocks };
    }
    function renderPreview() {
        const m = shownModel();
        const r = Core.renderPage(m.blocks, new Map(Store.getBlocks().map((b) => [b.id, b])));
        $('pb-live-preview').innerHTML = r.html || '<div class="flex h-full items-center justify-center text-slate-400 text-sm">Empty page</div>';
        $('page-dynamic-styles').textContent = r.css;
        $('preview-banner').classList.toggle('hidden', previewNumber == null);
        $('preview-banner-text').textContent = `Previewing v${previewNumber} (read-only). Your draft is untouched.`;
    }
    $('btn-exit-preview').addEventListener('click', () => { previewNumber = null; renderPreview(); });

    // ---- instance editor --------------------------------------------------
    function openEditor(i) {
        editingIndex = i;
        const inst = page.blocks[i];
        const block = Store.getBlock(inst.blockId);
        const box = $('instance-fields-container');
        if (!block) box.innerHTML = '<p class="text-sm text-red-600">The master block for this item no longer exists in the library.</p>';
        else if (!block.fields.length) box.innerHTML = '<p class="text-sm text-slate-600">This block has no editable fields. Open it in the Block Builder and use "Auto-bind fields", or set field keys in the properties panel.</p>';
        else box.innerHTML = block.fields.map((f) => {
            const v = inst.values[f.key] !== undefined ? inst.values[f.key] : f.default;
            const ctl = f.type === 'textarea'
                ? `<textarea rows="3" data-key="${esc(f.key)}" class="inst-field w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs">${esc(v)}</textarea>`
                : `<input type="text" data-key="${esc(f.key)}" class="inst-field w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs" value="${esc(v)}">`;
            return `<div class="bg-slate-50 p-3 rounded border border-slate-200"><label class="block text-xs font-bold text-slate-700 mb-1">${esc(f.label)} <span class="font-normal text-slate-400">${esc(f.type)}</span></label>${ctl}</div>`;
        }).join('');
        $('inst-custom-css').value = inst.customCss || '';
        $('instanceEditorModal').classList.remove('hidden');
    }
    const closeEditor = () => $('instanceEditorModal').classList.add('hidden');
    ['btn-close-modal', 'btn-cancel-modal', 'modalBackdrop'].forEach((id) => $(id).addEventListener('click', closeEditor));
    $('btn-save-instance').addEventListener('click', () => {
        if (editingIndex === null) return;
        const inst = page.blocks[editingIndex];
        mutate(() => {
            document.querySelectorAll('.inst-field').forEach((input) => { inst.values[input.dataset.key] = input.value; });
            inst.customCss = $('inst-custom-css').value;
        });
        closeEditor();
    });

    // ---- page controls ----------------------------------------------------
    $('page-select').addEventListener('change', (e) => loadPage(e.target.value));
    $('page-title-input').addEventListener('input', (e) => { page.title = e.target.value; persist(); renderPageSelect(); });
    [['seo-title', 'metaTitle'], ['seo-desc', 'metaDescription'], ['seo-og', 'ogImage']].forEach(([id, key]) =>
        $(id).addEventListener('input', (e) => { page.seo[key] = e.target.value; persist(); renderStatus(); }));

    $('btn-new-page').addEventListener('click', async () => {
        const r = await Ui.dialog({ title: 'New page', html: Ui.field('title', 'Page title', '', 'e.g. Contact'), actions: [{ label: 'Cancel', value: null }, { label: 'Create page', value: 'ok', primary: true }] });
        if (r.value !== 'ok') return;
        const p = Pages.blank(r.data.title.trim() || 'Untitled Page');
        Store.savePage(p);
        loadPage(p.id);
    });
    $('btn-delete-page').addEventListener('click', async () => {
        if (!(await Ui.confirm('Delete page', `Delete "${page.title}", all of its versions and its routes? This cannot be undone.`))) return;
        Store.deletePage(page.id);
        loadPage(Store.getPages()[0] && Store.getPages()[0].id);
    });
    $('btn-import').addEventListener('click', async () => { if (await IO.importFromPicker()) loadPage(page.id); });

    $('btn-export-json').addEventListener('click', async () => {
        const r = await Ui.dialog({
            title: 'Export page as JSON',
            html: `<label class="flex items-start gap-2"><input type="checkbox" name="bundle" checked class="mt-0.5"><span>Embed the master blocks used by this page, so the file imports cleanly into an empty site.</span></label>`,
            actions: [{ label: 'Cancel', value: null }, { label: 'Export', value: 'ok', primary: true }]
        });
        if (r.value === 'ok') IO.download(`${slugify(page.title)}.page.json`, JSON.stringify(IO.exportPage(page, r.data.bundle), null, 2));
    });
    $('btn-export-html').addEventListener('click', () => {
        const m = shownModel();
        IO.download(`${slugify(page.title)}.html`, Core.buildDocument(m, Store.getBlocks()), 'text/html');
    });

    // ---- versions ---------------------------------------------------------
    async function askLabel(title, def) {
        const r = await Ui.dialog({ title, html: Ui.field('label', 'Note for this version', def), actions: [{ label: 'Cancel', value: null }, { label: 'Save checkpoint', value: 'ok', primary: true }] });
        return r.value === 'ok' ? (r.data.label.trim() || def) : null;
    }
    $('btn-checkpoint').addEventListener('click', async () => {
        if (!Pages.isDirty(page)) return Ui.toast('Nothing has changed since the last checkpoint.');
        const label = await askLabel('Save checkpoint', 'Update');
        if (label === null) return;
        const n = Pages.commit(page, label);
        persist(); renderStatus();
        Ui.toast(`Saved checkpoint v${n}.`, 'ok');
    });
    $('btn-publish').addEventListener('click', async () => {
        if (!page.blocks.length) return Ui.toast('Add at least one block before publishing.', 'error');
        const hasRoute = Router.pageRoutes(page.id).length > 0;
        const dirty = Pages.isDirty(page);
        const r = await Ui.dialog({
            title: 'Publish page',
            html: `<p class="mb-3">${dirty ? 'Your draft has unsaved changes. It will be saved as a new checkpoint and published.' : `Publish v${Pages.latest(page).number} as the live version.`}</p>`
                + (dirty ? Ui.field('label', 'Note for this version', 'Published') : '')
                + (hasRoute ? '' : Ui.field('path', 'URL path (optional)', '/' + slugify(page.title), '/category1/product1')),
            actions: [{ label: 'Cancel', value: null }, { label: 'Publish', value: 'ok', primary: true }]
        });
        if (r.value !== 'ok') return;
        if (!hasRoute && r.data.path && r.data.path.trim()) {
            const res = Router.add({ path: r.data.path, type: 'page', pageId: page.id });
            if (res.error) return Ui.toast(res.error, 'error');
        }
        if (dirty) Pages.commit(page, (r.data.label || '').trim() || 'Published');
        page.publishedVersion = Pages.latest(page).number;
        persist(); renderStatus();
        const route = Router.pageRoutes(page.id)[0];
        Ui.toast(`Published v${page.publishedVersion}.` + (route ? ` Live at site.html?path=${route.path}` : ' Map a URL in the Router to view it.'), 'ok');
    });

    function renderHistory() {
        const rows = [...page.versions].reverse();
        $('history-list').innerHTML = rows.length ? rows.map((v) => `
            <div class="p-3">
                <div class="flex items-center justify-between">
                    <div class="font-semibold text-sm text-slate-800">v${v.number} ${page.publishedVersion === v.number ? '<span class="ml-1 bg-emerald-100 text-emerald-700 text-xs px-1.5 py-0.5 rounded">live</span>' : ''}</div>
                    <small class="text-xs text-slate-400">${esc(new Date(v.createdAt).toLocaleString())}</small>
                </div>
                <div class="text-xs text-slate-600 mt-0.5">${esc(v.label)} · by ${esc(v.createdBy)} · ${v.blocks.length} block${v.blocks.length === 1 ? '' : 's'}</div>
                <div class="flex gap-1.5 mt-2">
                    <button data-act="preview" data-n="${v.number}" class="border border-slate-300 text-slate-600 hover:bg-slate-50 text-xs px-2.5 py-1 rounded">Preview</button>
                    <button data-act="restore" data-n="${v.number}" class="border border-blue-500 text-blue-600 hover:bg-blue-50 text-xs px-2.5 py-1 rounded">Restore as new draft</button>
                    <button data-act="publish" data-n="${v.number}" class="border border-emerald-500 text-emerald-600 hover:bg-emerald-50 text-xs px-2.5 py-1 rounded">Publish</button>
                </div>
            </div>`).join('') : '<p class="p-3 text-xs text-slate-400">No checkpoints yet. Use "Checkpoint" to freeze the current draft as v1.</p>';
    }
    const history = $('historyDrawer');
    $('btn-history').addEventListener('click', () => { renderHistory(); history.classList.remove('hidden'); });
    $('btn-close-history').addEventListener('click', () => history.classList.add('hidden'));
    $('historyBackdrop').addEventListener('click', () => history.classList.add('hidden'));
    $('history-list').addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const n = +btn.dataset.n;
        if (btn.dataset.act === 'preview') { previewNumber = n; renderPreview(); history.classList.add('hidden'); }
        if (btn.dataset.act === 'publish') { page.publishedVersion = n; persist(); renderStatus(); renderHistory(); Ui.toast(`Published v${n}.`, 'ok'); }
        if (btn.dataset.act === 'restore') {
            if (Pages.isDirty(page) && !(await Ui.confirm('Restore version', 'Your current draft has unsaved changes. Save them as a checkpoint first, or they will be replaced.', 'Replace draft'))) return;
            const nn = Pages.restore(page, n);
            previewNumber = null; persist(); renderAll(); renderHistory();
            Ui.toast(`Restored v${n} as new version v${nn}. History is preserved.`, 'ok');
        }
    });

    // ---- AI page assistant ------------------------------------------------
    $('btn-ai').addEventListener('click', async () => {
        const r = await Ui.dialog({
            title: 'AI page assistant',
            html: `<label class="block text-xs font-bold mb-1">What should it do?</label>
                   <select name="mode" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm mb-3 bg-white"><option value="generate">Build a new page from a brief (replaces the draft)</option><option value="transform">Rewrite or translate this page's text</option></select>
                   <textarea name="prompt" rows="4" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm" placeholder="Brief, or instruction such as 'Translate to French' or 'Make the tone more playful'"></textarea>
                   <button type="button" id="ai-settings" class="mt-2 text-xs text-blue-600 hover:underline">AI settings (provider, key, model)</button>`,
            actions: [{ label: 'Cancel', value: null }, { label: 'Run', value: 'go', primary: true }]
        });
        if (r.value !== 'go' || !r.data.prompt.trim()) return;
        Ui.toast('Working...');
        try {
            if (r.data.mode === 'generate') await aiGenerate(r.data.prompt); else await aiTransform(r.data.prompt);
        } catch (e) { Ui.toast(e.message, 'error'); }
    });
    document.body.addEventListener('click', (e) => { if (e.target.id === 'ai-settings') AI.configure(); });

    async function aiGenerate(brief) {
        const lib = Store.getBlocks();
        const catalog = lib.map((b) => ({ id: b.id, name: b.name, category: b.category, fields: b.fields.map((f) => ({ key: f.key, type: f.type, default: f.default })) }));
        const out = await AI.ask(
            'You assemble website pages from a fixed library of blocks. Reply with ONLY JSON: {"title":string,"seo":{"metaTitle":string,"metaDescription":string},"blocks":[{"blockId":string,"values":{fieldKey:string}}]}. ' +
            'Use only blockIds from the catalog and only field keys that block defines. Write tailored copy for every text field. Keep image fields as their defaults unless you have a better https URL. Order blocks sensibly.',
            `Catalog:\n${JSON.stringify(catalog)}\n\nBrief: ${brief}`);
        const blocks = (out.blocks || []).map((b) => {
            const block = lib.find((x) => x.id === b.blockId);
            if (!block) return null;
            const inst = Pages.newInstance(block);
            block.fields.forEach((f) => { if (b.values && typeof b.values[f.key] === 'string') inst.values[f.key] = b.values[f.key]; });
            return inst;
        }).filter(Boolean);
        if (!blocks.length) throw new Error('The AI did not pick any blocks from your library.');
        if (Pages.isDirty(page) && page.blocks.length) Pages.commit(page, 'Before AI changes');
        previewNumber = null;
        page.blocks = blocks;
        if (out.title) page.title = out.title;
        page.seo = { ...page.seo, ...(out.seo || {}) };
        const n = Pages.commit(page, 'AI generated draft', 'ai');
        persist(); loadPage(page.id);
        Ui.toast(`Generated draft saved as v${n}. Review it before publishing.`, 'ok');
    }
    async function aiTransform(instruction) {
        const lib = Store.getBlocks();
        const payload = page.blocks.map((inst) => {
            const block = lib.find((b) => b.id === inst.blockId);
            const values = {};
            (block ? block.fields : []).filter((f) => f.type === 'text' || f.type === 'textarea').forEach((f) => { values[f.key] = inst.values[f.key] !== undefined ? inst.values[f.key] : f.default; });
            return { instanceId: inst.instanceId, values };
        });
        if (!payload.length) throw new Error('This page has no blocks to rewrite.');
        const out = await AI.ask(
            'You rewrite website copy. Reply with ONLY JSON: {"blocks":[{"instanceId":string,"values":{fieldKey:string}}]}. Keep every instanceId and every key exactly as given; change only the string values according to the instruction.',
            `Instruction: ${instruction}\n\n${JSON.stringify({ blocks: payload })}`);
        if (Pages.isDirty(page)) Pages.commit(page, 'Before AI changes');
        let changed = 0;
        (out.blocks || []).forEach((b) => {
            const inst = page.blocks.find((i) => i.instanceId === b.instanceId);
            const src = payload.find((p) => p.instanceId === b.instanceId);
            if (!inst || !src) return;
            Object.keys(src.values).forEach((k) => { if (typeof (b.values || {})[k] === 'string') { inst.values[k] = b.values[k]; changed++; } });
        });
        if (!changed) throw new Error('The AI returned no usable changes.');
        const n = Pages.commit(page, 'AI: ' + instruction.slice(0, 60), 'ai');
        previewNumber = null; persist(); renderAll();
        Ui.toast(`Updated ${changed} field(s), saved as v${n}.`, 'ok');
    }

    // ---- boot -------------------------------------------------------------
    loadPage(Store.currentPageId());
});
