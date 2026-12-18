/** MiniCMS Phase 1 - Block Builder */
document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const previewEl = $('block-live-preview');
    const styleEl = $('dynamic-block-style');
    const visualCanvas = $('visual-canvas');
    const codeHtml = $('code-html');
    const codeCss = $('code-css');
    const nameInput = $('block-name-input');
    const catInput = $('block-category-input');
    const inspector = $('inspector-panel');
    const drawer = $('libraryDrawer');
    const bound = new WeakSet();
    let currentBlockId = null;
    let currentJs = '';
    let selectedElement = null;

    const COMPONENT_TEMPLATES = {
        section: `<section class="py-8 px-6"><div class="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6"><div class="p-4 border border-dashed border-slate-300 rounded"><p class="text-slate-700">Left column content</p></div><div class="p-4 border border-dashed border-slate-300 rounded"><p class="text-slate-700">Right column content</p></div></div></section>`,
        heading: `<h2 class="text-2xl font-bold text-slate-900 my-2">New heading</h2>`,
        paragraph: `<p class="text-slate-600 my-2">Click this paragraph to edit its text and Tailwind styles.</p>`,
        image: `<img src="https://placehold.co/800x400?text=Sample+Image" class="w-full h-auto rounded-lg my-2" alt="Sample image">`,
        button: `<a href="#" class="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md my-2 transition">Click here</a>`,
        card: `<div class="max-w-sm bg-white border border-slate-200 rounded-lg shadow my-2 overflow-hidden"><img src="https://placehold.co/400x250?text=Card+Image" class="w-full h-44 object-cover" alt="Card"><div class="p-5"><h5 class="text-lg font-bold text-slate-900 mb-2">Card title</h5><p class="text-sm text-slate-600 mb-4">Short card description text.</p><a href="#" class="inline-block text-xs font-semibold text-blue-600 border border-blue-600 px-3 py-1.5 rounded hover:bg-blue-50">Learn more</a></div></div>`
    };

    // ---- tabs & drawer ----------------------------------------------------
    const ON = 'px-3 py-1.5 text-xs font-semibold rounded-t border border-b-0 border-slate-200 bg-white text-blue-600';
    const OFF = 'px-3 py-1.5 text-xs font-semibold rounded-t border border-transparent text-slate-500 hover:text-slate-700';
    $('tab-btn-visual').addEventListener('click', () => { $('visual-pane').classList.remove('hidden'); $('code-pane').classList.add('hidden'); $('tab-btn-visual').className = ON; $('tab-btn-code').className = OFF; });
    $('tab-btn-code').addEventListener('click', () => { $('code-pane').classList.remove('hidden'); $('visual-pane').classList.add('hidden'); $('tab-btn-code').className = ON; $('tab-btn-visual').className = OFF; });
    $('btn-open-library').addEventListener('click', () => drawer.classList.remove('hidden'));
    $('btn-close-library').addEventListener('click', () => drawer.classList.add('hidden'));
    $('libraryBackdrop').addEventListener('click', () => drawer.classList.add('hidden'));

    document.querySelectorAll('.view-btn').forEach((btn) => btn.addEventListener('click', () => {
        document.querySelectorAll('.view-btn').forEach((b) => { b.classList.remove('bg-slate-800', 'text-white'); b.classList.add('bg-white', 'text-slate-600'); });
        btn.classList.remove('bg-white', 'text-slate-600'); btn.classList.add('bg-slate-800', 'text-white');
        previewEl.className = `preview-canvas view-${btn.dataset.view}`;
    }));

    // ---- two-way sync -----------------------------------------------------
    function updatePreview() {
        previewEl.innerHTML = Core.hydrate(codeHtml.value);
        styleEl.textContent = Core.scopeCss(codeCss.value, '#block-live-preview');
        const fields = Core.discoverFields(codeHtml.value);
        const s = $('fields-summary');
        s.textContent = fields.length ? `${fields.length} editable field${fields.length > 1 ? 's' : ''}` : 'No editable fields yet';
        s.title = fields.map((f) => f.key).join(', ');
    }
    function syncFromCode() {
        updatePreview();
        visualCanvas.innerHTML = Core.hydrate(codeHtml.value);
        attachVisualListeners();
    }
    function syncFromVisual() {
        const clone = visualCanvas.cloneNode(true);
        clone.querySelectorAll('.cms-editable-el').forEach((el) => {
            el.classList.remove('cms-editable-el', 'selected-el');
            if (el.classList.length === 0) el.removeAttribute('class');
        });
        codeHtml.value = clone.innerHTML.replace(/></g, '>\n<').trim();
        updatePreview();
    }

    function attachVisualListeners() {
        visualCanvas.querySelectorAll('section, div, h1, h2, h3, h4, h5, h6, p, a, button, img').forEach((el) => {
            el.classList.add('cms-editable-el');
            if (bound.has(el)) return;
            bound.add(el);
            el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); selectVisualElement(el); });
        });
    }

    // ---- inspector --------------------------------------------------------
    function selectVisualElement(el) {
        if (selectedElement) selectedElement.classList.remove('selected-el');
        selectedElement = el;
        el.classList.add('selected-el');
        const tag = el.tagName;
        const isImg = tag === 'IMG';
        const isLink = tag === 'A';
        const hasText = !isImg && el.children.length === 0; // never offer to overwrite containers
        const keyOf = (a) => esc(el.getAttribute(a) || '');
        const input = (id, label, val, ph = '') => `<div class="mb-2.5"><label class="block text-xs font-bold text-slate-700 mb-1">${label}</label><input type="text" id="${id}" class="w-full border border-slate-300 rounded px-2 py-1 text-xs" value="${val}" placeholder="${ph}"></div>`;

        let html = `<div class="mb-2.5"><span class="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded">&lt;${tag.toLowerCase()}&gt;</span></div>`;
        if (isImg) html += input('prop-src', 'Image URL', esc(el.getAttribute('src') || ''));
        if (hasText) html += `<div class="mb-2.5"><label class="block text-xs font-bold text-slate-700 mb-1">Text</label><textarea id="prop-text" class="w-full border border-slate-300 rounded px-2 py-1 text-xs" rows="2">${esc(el.textContent)}</textarea></div>`;
        if (isLink) html += input('prop-href', 'Link URL (href)', esc(el.getAttribute('href') || '#'));
        if (isImg) html += input('prop-key-src', 'Field key for image', keyOf('data-field-src'), 'blank = fixed image');
        else if (hasText) html += input('prop-key', 'Field key for text', keyOf('data-field'), 'blank = fixed text');
        if (isLink) html += input('prop-key-href', 'Field key for link', keyOf('data-field-href'), 'blank = fixed link');
        html += `
            <div class="mb-2.5"><label class="block text-xs font-bold text-slate-700 mb-1">Text alignment</label>
                <select id="prop-align" class="w-full border border-slate-300 rounded px-2 py-1 text-xs bg-white"><option value="">Default</option><option value="text-left">Left</option><option value="text-center">Center</option><option value="text-right">Right</option></select></div>
            <div class="mb-2.5"><label class="block text-xs font-bold text-slate-700 mb-1">Background</label>
                <select id="prop-bg" class="w-full border border-slate-300 rounded px-2 py-1 text-xs bg-white"><option value="">Transparent</option><option value="bg-slate-100 text-slate-900">Light gray</option><option value="bg-slate-900 text-white">Dark</option><option value="bg-blue-600 text-white">Blue</option><option value="bg-emerald-600 text-white">Emerald</option></select></div>
            <div class="mb-3"><label class="block text-xs font-bold text-slate-700 mb-1">Padding</label>
                <select id="prop-pad" class="w-full border border-slate-300 rounded px-2 py-1 text-xs bg-white"><option value="">None</option><option value="p-4">Small</option><option value="p-8">Medium</option><option value="py-16">Large vertical</option></select></div>
            <button id="btn-del-el" class="w-full border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold py-1.5 rounded transition"><i class="bi bi-trash mr-1"></i>Remove element</button>`;
        inspector.innerHTML = html;

        const on = (id, evt, fn) => { const n = $(id); if (n) n.addEventListener(evt, fn); };
        const setKey = (attr) => (e) => {
            const v = e.target.value.trim().replace(/[^A-Za-z0-9_-]/g, '');
            if (v) el.setAttribute(attr, v); else el.removeAttribute(attr);
            syncFromVisual();
        };
        on('prop-src', 'input', (e) => { el.setAttribute('src', e.target.value); syncFromVisual(); });
        on('prop-text', 'input', (e) => { el.textContent = e.target.value; syncFromVisual(); });
        on('prop-href', 'input', (e) => { el.setAttribute('href', e.target.value); syncFromVisual(); });
        on('prop-key-src', 'change', setKey('data-field-src'));
        on('prop-key', 'change', setKey('data-field'));
        on('prop-key-href', 'change', setKey('data-field-href'));
        on('prop-align', 'change', (e) => { el.classList.remove('text-left', 'text-center', 'text-right'); if (e.target.value) el.classList.add(e.target.value); syncFromVisual(); });
        on('prop-bg', 'change', (e) => { el.classList.remove('bg-slate-100', 'bg-slate-900', 'bg-blue-600', 'bg-emerald-600', 'text-slate-900', 'text-white'); if (e.target.value) el.classList.add(...e.target.value.split(' ')); syncFromVisual(); });
        on('prop-pad', 'change', (e) => { el.classList.remove('p-4', 'p-8', 'py-16'); if (e.target.value) el.classList.add(e.target.value); syncFromVisual(); });
        on('btn-del-el', 'click', () => { el.remove(); selectedElement = null; inspector.innerHTML = '<p class="text-slate-400 text-xs">Element removed.</p>'; syncFromVisual(); });
    }

    // ---- drag & drop ------------------------------------------------------
    document.querySelectorAll('.draggable-comp').forEach((item) => item.addEventListener('dragstart', (e) => e.dataTransfer.setData('componentType', item.dataset.type)));
    visualCanvas.addEventListener('dragover', (e) => { e.preventDefault(); visualCanvas.classList.add('drag-over'); });
    visualCanvas.addEventListener('dragleave', () => visualCanvas.classList.remove('drag-over'));
    visualCanvas.addEventListener('drop', (e) => {
        e.preventDefault();
        visualCanvas.classList.remove('drag-over');
        const type = e.dataTransfer.getData('componentType');
        if (!COMPONENT_TEMPLATES[type]) return;
        // dropped elements arrive already bound to unique field keys, so they are editable on pages straight away
        visualCanvas.insertAdjacentHTML('beforeend', Core.autoBind(COMPONENT_TEMPLATES[type], codeHtml.value));
        attachVisualListeners();
        syncFromVisual();
    });

    codeHtml.addEventListener('input', syncFromCode);
    codeCss.addEventListener('input', updatePreview);

    $('btn-autobind').addEventListener('click', () => {
        codeHtml.value = Core.autoBind(codeHtml.value);
        syncFromCode();
        Ui.toast(`Bound fields. ${Core.discoverFields(codeHtml.value).length} editable field(s) now.`, 'ok');
    });

    // ---- library ----------------------------------------------------------
    function editorBlock() {
        const prev = Store.getBlock(currentBlockId);
        return Core.normalizeBlock({
            id: currentBlockId || uid('blk'), name: nameInput.value.trim() || 'Untitled Block', category: catInput.value.trim() || 'General',
            tags: prev ? prev.tags : [], html: codeHtml.value, css: codeCss.value, js: currentJs, fields: prev ? prev.fields : []
        });
    }
    function loadBlock(b) {
        currentBlockId = b.id; currentJs = b.js || '';
        nameInput.value = b.name; catInput.value = b.category || '';
        codeHtml.value = b.html; codeCss.value = b.css || '';
        syncFromCode();
    }
    function refreshLibraryUI() {
        const all = Store.getBlocks();
        $('lib-count').textContent = all.length;
        const q = $('library-search').value.trim().toLowerCase();
        const rows = all.filter((b) => `${b.name} ${b.category}`.toLowerCase().includes(q));
        $('library-list').innerHTML = rows.length ? rows.map((b) => `
            <div class="p-3 flex justify-between items-center hover:bg-slate-50">
                <div class="min-w-0">
                    <div class="font-semibold text-sm text-slate-800 truncate">${esc(b.name)}</div>
                    <small class="text-xs text-slate-400">${esc(b.category)} · ${b.fields.length} field${b.fields.length === 1 ? '' : 's'}</small>
                </div>
                <div class="flex gap-1.5 shrink-0">
                    <button data-act="load" data-id="${esc(b.id)}" class="border border-blue-500 text-blue-600 hover:bg-blue-50 text-xs px-2.5 py-1 rounded">Load</button>
                    <button data-act="dup" data-id="${esc(b.id)}" class="border border-slate-300 text-slate-600 hover:bg-slate-50 text-xs px-2 py-1 rounded" title="Duplicate"><i class="bi bi-copy"></i></button>
                    <button data-act="del" data-id="${esc(b.id)}" class="border border-red-300 text-red-600 hover:bg-red-50 text-xs px-2 py-1 rounded" title="Delete"><i class="bi bi-trash"></i></button>
                </div>
            </div>`).join('') : '<p class="p-3 text-xs text-slate-400">No blocks match.</p>';
    }
    $('library-search').addEventListener('input', refreshLibraryUI);
    $('library-list').addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-act]');
        if (!btn) return;
        const b = Store.getBlock(btn.dataset.id);
        if (!b) return;
        if (btn.dataset.act === 'load') { loadBlock(b); drawer.classList.add('hidden'); }
        if (btn.dataset.act === 'dup') { Store.saveBlock({ ...clone(b), id: uid('blk'), name: b.name + ' (copy)' }); refreshLibraryUI(); }
        if (btn.dataset.act === 'del' && await Ui.confirm('Delete block', `Delete "${b.name}" from the library? Pages using it will show a "missing block" notice.`)) {
            Store.deleteBlock(b.id);
            if (b.id === currentBlockId) currentBlockId = null;
            refreshLibraryUI();
        }
    });

    $('btn-save-block').addEventListener('click', () => {
        const block = editorBlock();
        Store.saveBlock(block);
        currentBlockId = block.id;
        refreshLibraryUI();
        Ui.toast(`Saved "${block.name}" to the library.`, 'ok');
        if (!block.fields.length) Ui.toast('This block has no editable fields yet. Use "Auto-bind fields" so editors can change its content on pages.');
    });
    $('btn-new-block').addEventListener('click', () => {
        currentBlockId = null; currentJs = '';
        nameInput.value = ''; catInput.value = '';
        codeHtml.value = `<section class="py-12 px-6">\n  <div class="max-w-5xl mx-auto">\n    <h2 data-field="title" class="text-2xl font-bold">New block</h2>\n  </div>\n</section>`;
        codeCss.value = '';
        syncFromCode();
    });
    $('btn-export').addEventListener('click', () => {
        const b = editorBlock();
        IO.download(`${slugify(b.name)}.block.json`, JSON.stringify(IO.exportBlock(b), null, 2));
    });
    $('btn-import').addEventListener('click', async () => { if (await IO.importFromPicker()) refreshLibraryUI(); });

    // ---- AI block generator ----------------------------------------------
    $('btn-ai').addEventListener('click', async () => {
        const r = await Ui.dialog({
            title: 'Generate a block with AI',
            html: `<label class="block text-xs font-bold mb-1">Describe the block</label>
                   <textarea name="prompt" rows="4" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-sm" placeholder="A 3-tier pricing section with a highlighted 'Most popular' card"></textarea>
                   <button type="button" id="ai-settings" class="mt-2 text-xs text-blue-600 hover:underline">AI settings (provider, key, model)</button>`,
            actions: [{ label: 'Cancel', value: null }, { label: 'Generate', value: 'go', primary: true }]
        });
        if (r.value !== 'go' || !r.data.prompt.trim()) return;
        Ui.toast('Generating...');
        try {
            const out = await AI.ask(
                'You design reusable Tailwind CSS page sections for a CMS. Reply with ONLY a JSON object: {"name":string,"category":string,"html":string,"css":string}. ' +
                'html is a single responsive <section> using Tailwind utility classes. Mark every piece of editable content: data-field="key" on text elements, data-field-href="key" on links, data-field-src="key" on images (camelCase unique keys). ' +
                'Use https://placehold.co images. No <script>, no inline event handlers. css may be an empty string.', r.data.prompt);
            if (!out.html) throw new Error('The AI response had no html.');
            currentBlockId = null; currentJs = '';
            nameInput.value = out.name || 'AI block'; catInput.value = out.category || 'General';
            codeHtml.value = out.html; codeCss.value = out.css || '';
            syncFromCode();
            Ui.toast('Block generated. Review it, then save it to the library.', 'ok');
        } catch (e) { Ui.toast(e.message, 'error'); }
    });
    document.body.addEventListener('click', (e) => { if (e.target.id === 'ai-settings') AI.configure(); });

    // ---- boot -------------------------------------------------------------
    const first = Store.getBlocks()[0];
    if (first) loadBlock(first); else $('btn-new-block').click();
    refreshLibraryUI();
});
