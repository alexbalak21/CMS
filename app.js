/**
 * MiniCMS MVP - Core Logic (Tailwind CSS Edition)
 * Uses localStorage to persist blocks and page state between views.
 */

const STORAGE_KEYS = {
    BLOCKS: 'minicms_tailwind_blocks_library',
    PAGE: 'minicms_tailwind_current_page'
};

// ============================================================================
// 1. PREBUILT STARTER BLOCKS (Tailwind CSS)
// ============================================================================
const STARTER_BLOCKS = [
    {
        id: 'starter-hero',
        name: 'Hero Banner',
        html: `<section class="py-16 px-6 text-center bg-blue-600 text-white">
  <div class="max-w-4xl mx-auto py-6">
    <h1 class="text-4xl md:text-5xl font-extrabold tracking-tight mb-4">Welcome to Our Website</h1>
    <p class="text-lg md:text-xl text-blue-100 mb-8 max-w-2xl mx-auto">Build modern, responsive pages without writing a single line of code using our intuitive Tailwind CMS.</p>
    <a href="#" class="inline-block bg-white text-blue-600 font-semibold px-6 py-3 rounded-lg shadow hover:bg-blue-50 transition">Get Started</a>
  </div>
</section>`,
        css: ''
    },
    {
        id: 'starter-features',
        name: '3-Column Feature Cards',
        html: `<section class="py-16 px-6 bg-white">
  <div class="max-w-6xl mx-auto">
    <h2 class="text-3xl font-bold text-center text-slate-900 mb-12">Our Key Features</h2>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div class="bg-white rounded-xl shadow-md overflow-hidden border border-slate-100">
        <img src="https://placehold.co/600x400?text=Feature+1" class="w-full h-48 object-cover" alt="Feature 1">
        <div class="p-6">
          <h3 class="text-xl font-bold text-slate-800 mb-2">Fast & Simple</h3>
          <p class="text-slate-600 text-sm leading-relaxed">Assemble reusable sections in clicks and publish right away.</p>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-md overflow-hidden border border-slate-100">
        <img src="https://placehold.co/600x400?text=Feature+2" class="w-full h-48 object-cover" alt="Feature 2">
        <div class="p-6">
          <h3 class="text-xl font-bold text-slate-800 mb-2">100% Responsive</h3>
          <p class="text-slate-600 text-sm leading-relaxed">Pages automatically adapt across mobile, tablet, and desktop screens.</p>
        </div>
      </div>
      <div class="bg-white rounded-xl shadow-md overflow-hidden border border-slate-100">
        <img src="https://placehold.co/600x400?text=Feature+3" class="w-full h-48 object-cover" alt="Feature 3">
        <div class="p-6">
          <h3 class="text-xl font-bold text-slate-800 mb-2">Clean Export</h3>
          <p class="text-slate-600 text-sm leading-relaxed">Download standalone HTML5 files powered by Tailwind CSS.</p>
        </div>
      </div>
    </div>
  </div>
</section>`,
        css: ''
    },
    {
        id: 'starter-cta',
        name: 'Call-to-Action Section',
        html: `<section class="py-12 px-6 bg-slate-900 text-white">
  <div class="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
    <div>
      <h3 class="text-2xl font-bold mb-1">Ready to launch your project?</h3>
      <p class="text-slate-400">Contact our team today for a personalized walkthrough.</p>
    </div>
    <a href="#" class="bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold px-6 py-3 rounded-lg transition whitespace-nowrap">Contact Us</a>
  </div>
</section>`,
        css: ''
    }
];

// ============================================================================
// 2. DATA ACCESS LAYER (localStorage)
// ============================================================================
const Store = {
    init() {
        if (!localStorage.getItem(STORAGE_KEYS.BLOCKS)) {
            localStorage.setItem(STORAGE_KEYS.BLOCKS, JSON.stringify(STARTER_BLOCKS));
        }
        if (!localStorage.getItem(STORAGE_KEYS.PAGE)) {
            localStorage.setItem(STORAGE_KEYS.PAGE, JSON.stringify([]));
        }
    },
    getBlocks() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.BLOCKS) || '[]');
    },
    saveBlock(block) {
        const blocks = this.getBlocks();
        const index = blocks.findIndex(b => b.id === block.id);
        if (index >= 0) {
            blocks[index] = block;
        } else {
            blocks.push(block);
        }
        localStorage.setItem(STORAGE_KEYS.BLOCKS, JSON.stringify(blocks));
    },
    deleteBlock(id) {
        const blocks = this.getBlocks().filter(b => b.id !== id);
        localStorage.setItem(STORAGE_KEYS.BLOCKS, JSON.stringify(blocks));
    },
    getPageInstances() {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.PAGE) || '[]');
    },
    savePageInstances(instances) {
        localStorage.setItem(STORAGE_KEYS.PAGE, JSON.stringify(instances));
    }
};

Store.init();

document.addEventListener('DOMContentLoaded', () => {
    const pageType = document.body.dataset.page;
    if (pageType === 'block-builder') initBlockBuilder();
    if (pageType === 'page-builder') initPageBuilder();
});

// ============================================================================
// 3. BLOCK BUILDER LOGIC
// ============================================================================
function initBlockBuilder() {
    let currentBlockId = null;
    let selectedElement = null;

    const previewEl = document.getElementById('block-live-preview');
    const styleEl = document.getElementById('dynamic-block-style');
    const visualCanvas = document.getElementById('visual-canvas');
    const codeHtml = document.getElementById('code-html');
    const codeCss = document.getElementById('code-css');
    const nameInput = document.getElementById('block-name-input');
    const inspector = document.getElementById('inspector-panel');

    // Tailwind Element Templates
    const COMPONENT_TEMPLATES = {
        section: `<section class="py-8 px-6"><div class="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6"><div class="p-4 border border-dashed border-slate-300 rounded"><p class="text-slate-700">Left column content</p></div><div class="p-4 border border-dashed border-slate-300 rounded"><p class="text-slate-700">Right column content</p></div></div></section>`,
        heading: `<h2 class="text-2xl font-bold text-slate-900 my-2">New Heading</h2>`,
        paragraph: `<p class="text-slate-600 my-2">Click this paragraph to edit its text and Tailwind styles.</p>`,
        image: `<img src="https://placehold.co/800x400?text=Sample+Image" class="w-full h-auto rounded-lg my-2" alt="Sample Image">`,
        button: `<a href="#" class="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-md my-2 transition">Click Here</a>`,
        card: `<div class="max-w-sm bg-white border border-slate-200 rounded-lg shadow my-2 overflow-hidden"><img src="https://placehold.co/400x250?text=Card+Image" class="w-full h-44 object-cover" alt="Card"><div class="p-5"><h5 class="text-lg font-bold text-slate-900 mb-2">Card Title</h5><p class="text-sm text-slate-600 mb-4">Short card description text.</p><a href="#" class="inline-block text-xs font-semibold text-blue-600 border border-blue-600 px-3 py-1.5 rounded hover:bg-blue-50">Learn More</a></div></div>`
    };

    // Tab Switching (Visual vs Code)
    const tabVisual = document.getElementById('tab-btn-visual');
    const tabCode = document.getElementById('tab-btn-code');
    const paneVisual = document.getElementById('visual-pane');
    const paneCode = document.getElementById('code-pane');

    tabVisual.addEventListener('click', () => {
        paneVisual.classList.remove('hidden');
        paneCode.classList.add('hidden');
        tabVisual.className = 'px-3 py-1.5 text-xs font-semibold rounded-t border border-b-0 border-slate-200 bg-white text-blue-600';
        tabCode.className = 'px-3 py-1.5 text-xs font-semibold rounded-t border border-transparent text-slate-500 hover:text-slate-700';
    });

    tabCode.addEventListener('click', () => {
        paneCode.classList.remove('hidden');
        paneVisual.classList.add('hidden');
        tabCode.className = 'px-3 py-1.5 text-xs font-semibold rounded-t border border-b-0 border-slate-200 bg-white text-blue-600';
        tabVisual.className = 'px-3 py-1.5 text-xs font-semibold rounded-t border border-transparent text-slate-500 hover:text-slate-700';
    });

    // Slide-over Drawer Controls
    const drawer = document.getElementById('libraryDrawer');
    document.getElementById('btn-open-library').addEventListener('click', () => drawer.classList.remove('hidden'));
    document.getElementById('btn-close-library').addEventListener('click', () => drawer.classList.add('hidden'));
    document.getElementById('libraryBackdrop').addEventListener('click', () => drawer.classList.add('hidden'));

    function syncFromCode() {
        const html = codeHtml.value;
        const css = codeCss.value;
        previewEl.innerHTML = html;
        styleEl.textContent = css;
        renderVisualCanvas(html);
    }

    function syncFromVisual() {
        const clone = visualCanvas.cloneNode(true);
        clone.querySelectorAll('.cms-editable-el').forEach(el => {
            el.classList.remove('cms-editable-el', 'selected-el');
            if (el.classList.length === 0) el.removeAttribute('class');
        });
        const cleanHtml = formatHTML(clone.innerHTML);
        codeHtml.value = cleanHtml;
        previewEl.innerHTML = cleanHtml;
    }

    function renderVisualCanvas(html) {
        visualCanvas.innerHTML = html;
        attachVisualListeners();
    }

    function attachVisualListeners() {
        const elements = visualCanvas.querySelectorAll('section, div, h1, h2, h3, h4, h5, p, a, button, img');
        elements.forEach(el => {
            el.classList.add('cms-editable-el');
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                selectVisualElement(el);
            });
        });
    }

    function selectVisualElement(el) {
        if (selectedElement) selectedElement.classList.remove('selected-el');
        selectedElement = el;
        el.classList.add('selected-el');

        const isImg = el.tagName === 'IMG';
        const isLink = el.tagName === 'A';

        let html = `
            <div class="mb-2.5">
                <span class="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded">Tag: &lt;${el.tagName.toLowerCase()}&gt;</span>
            </div>
        `;

        if (isImg) {
            html += `
                <div class="mb-2.5">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Image URL</label>
                    <input type="text" id="prop-src" class="w-full border border-slate-300 rounded px-2 py-1 text-xs" value="${el.getAttribute('src') || ''}">
                </div>
            `;
        } else {
            html += `
                <div class="mb-2.5">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Text Content</label>
                    <textarea id="prop-text" class="w-full border border-slate-300 rounded px-2 py-1 text-xs" rows="2">${el.innerText}</textarea>
                </div>
            `;
        }

        if (isLink) {
            html += `
                <div class="mb-2.5">
                    <label class="block text-xs font-bold text-slate-700 mb-1">Link URL (href)</label>
                    <input type="text" id="prop-href" class="w-full border border-slate-300 rounded px-2 py-1 text-xs" value="${el.getAttribute('href') || '#'}">
                </div>
            `;
        }

        html += `
            <div class="mb-2.5">
                <label class="block text-xs font-bold text-slate-700 mb-1">Text Alignment</label>
                <select id="prop-align" class="w-full border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                    <option value="">Default</option>
                    <option value="text-left">Left (text-left)</option>
                    <option value="text-center">Center (text-center)</option>
                    <option value="text-right">Right (text-right)</option>
                </select>
            </div>
            <div class="mb-2.5">
                <label class="block text-xs font-bold text-slate-700 mb-1">Background Color</label>
                <select id="prop-bg" class="w-full border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                    <option value="">Transparent</option>
                    <option value="bg-slate-100 text-slate-900">Light Gray (bg-slate-100)</option>
                    <option value="bg-slate-900 text-white">Dark (bg-slate-900)</option>
                    <option value="bg-blue-600 text-white">Blue (bg-blue-600)</option>
                    <option value="bg-emerald-600 text-white">Emerald (bg-emerald-600)</option>
                </select>
            </div>
            <div class="mb-3">
                <label class="block text-xs font-bold text-slate-700 mb-1">Padding</label>
                <select id="prop-pad" class="w-full border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                    <option value="">None</option>
                    <option value="p-4">Small (p-4)</option>
                    <option value="p-8">Medium (p-8)</option>
                    <option value="py-16">Large Vertical (py-16)</option>
                </select>
            </div>
            <button id="btn-del-el" class="w-full border border-red-300 text-red-600 hover:bg-red-50 text-xs font-semibold py-1.5 rounded transition">
                <i class="bi bi-trash mr-1"></i>Remove Element
            </button>
        `;

        inspector.innerHTML = html;

        if (isImg) {
            document.getElementById('prop-src').addEventListener('input', (e) => {
                el.setAttribute('src', e.target.value);
                syncFromVisual();
            });
        } else {
            document.getElementById('prop-text').addEventListener('input', (e) => {
                el.innerText = e.target.value;
                syncFromVisual();
            });
        }

        if (isLink) {
            document.getElementById('prop-href').addEventListener('input', (e) => {
                el.setAttribute('href', e.target.value);
                syncFromVisual();
            });
        }

        document.getElementById('prop-align').addEventListener('change', (e) => {
            el.classList.remove('text-left', 'text-center', 'text-right');
            if (e.target.value) el.classList.add(e.target.value);
            syncFromVisual();
        });

        document.getElementById('prop-bg').addEventListener('change', (e) => {
            el.classList.remove('bg-slate-100', 'bg-slate-900', 'bg-blue-600', 'bg-emerald-600', 'text-slate-900', 'text-white');
            if (e.target.value) el.classList.add(...e.target.value.split(' '));
            syncFromVisual();
        });

        document.getElementById('prop-pad').addEventListener('change', (e) => {
            el.classList.remove('p-4', 'p-8', 'py-16');
            if (e.target.value) el.classList.add(e.target.value);
            syncFromVisual();
        });

        document.getElementById('btn-del-el').addEventListener('click', () => {
            el.remove();
            inspector.innerHTML = '<p class="text-slate-400 text-xs">Element removed.</p>';
            syncFromVisual();
        });
    }

    document.querySelectorAll('.draggable-comp').forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('componentType', item.dataset.type);
        });
    });

    visualCanvas.addEventListener('dragover', (e) => {
        e.preventDefault();
        visualCanvas.classList.add('drag-over');
    });

    visualCanvas.addEventListener('dragleave', () => {
        visualCanvas.classList.remove('drag-over');
    });

    visualCanvas.addEventListener('drop', (e) => {
        e.preventDefault();
        visualCanvas.classList.remove('drag-over');
        const type = e.dataTransfer.getData('componentType');
        if (type && COMPONENT_TEMPLATES[type]) {
            visualCanvas.insertAdjacentHTML('beforeend', COMPONENT_TEMPLATES[type]);
            attachVisualListeners();
            syncFromVisual();
        }
    });

    codeHtml.addEventListener('input', syncFromCode);
    codeCss.addEventListener('input', syncFromCode);

    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-btn').forEach(b => {
                b.classList.remove('bg-slate-800', 'text-white');
                b.classList.add('bg-white', 'text-slate-600');
            });
            btn.classList.remove('bg-white', 'text-slate-600');
            btn.classList.add('bg-slate-800', 'text-white');
            previewEl.className = `preview-canvas view-${btn.dataset.view}`;
        });
    });

    function refreshLibraryUI() {
        const blocks = Store.getBlocks();
        document.getElementById('lib-count').textContent = blocks.length;
        const list = document.getElementById('library-list');
        list.innerHTML = blocks.map(b => `
            <div class="p-3 flex justify-between items-center hover:bg-slate-50">
                <div>
                    <div class="font-semibold text-sm text-slate-800">${b.name}</div>
                    <small class="text-xs text-slate-400">ID: ${b.id}</small>
                </div>
                <div class="flex gap-1.5">
                    <button class="border border-blue-500 text-blue-600 hover:bg-blue-50 text-xs px-2.5 py-1 rounded btn-load-block" data-id="${b.id}">Load</button>
                    <button class="border border-red-300 text-red-600 hover:bg-red-50 text-xs px-2 py-1 rounded btn-del-block" data-id="${b.id}"><i class="bi bi-trash"></i></button>
                </div>
            </div>
        `).join('');

        list.querySelectorAll('.btn-load-block').forEach(btn => {
            btn.addEventListener('click', () => {
                const block = Store.getBlocks().find(b => b.id === btn.dataset.id);
                if (block) {
                    currentBlockId = block.id;
                    nameInput.value = block.name;
                    codeHtml.value = block.html;
                    codeCss.value = block.css || '';
                    syncFromCode();
                    drawer.classList.add('hidden');
                }
            });
        });

        list.querySelectorAll('.btn-del-block').forEach(btn => {
            btn.addEventListener('click', () => {
                if (confirm('Delete this block from the library?')) {
                    Store.deleteBlock(btn.dataset.id);
                    refreshLibraryUI();
                }
            });
        });
    }

    document.getElementById('btn-save-block').addEventListener('click', () => {
        const name = nameInput.value.trim() || 'Untitled Block';
        const block = {
            id: currentBlockId || 'block-' + Date.now(),
            name: name,
            html: codeHtml.value,
            css: codeCss.value
        };
        Store.saveBlock(block);
        currentBlockId = block.id;
        refreshLibraryUI();
        alert(`Block "${name}" saved to library!`);
    });

    document.getElementById('btn-new-block').addEventListener('click', () => {
        currentBlockId = null;
        nameInput.value = '';
        codeHtml.value = `<section class="py-12 px-6">
  <div class="max-w-5xl mx-auto">
    <h2 class="text-2xl font-bold">New Block</h2>
  </div>
</section>`;
        codeCss.value = '';
        syncFromCode();
    });

    const initialBlocks = Store.getBlocks();
    if (initialBlocks.length > 0) {
        currentBlockId = initialBlocks[0].id;
        nameInput.value = initialBlocks[0].name;
        codeHtml.value = initialBlocks[0].html;
        codeCss.value = initialBlocks[0].css;
        syncFromCode();
    }
    refreshLibraryUI();
}

// ============================================================================
// 4. PAGE BUILDER LOGIC
// ============================================================================
function initPageBuilder() {
    const availableContainer = document.getElementById('pb-available-blocks');
    const stackContainer = document.getElementById('pb-page-stack');
    const livePreview = document.getElementById('pb-live-preview');
    const pageStyles = document.getElementById('page-dynamic-styles');
    const modal = document.getElementById('instanceEditorModal');
    let editingInstanceIndex = null;

    function closeModal() {
        modal.classList.add('hidden');
    }

    document.getElementById('btn-close-modal').addEventListener('click', closeModal);
    document.getElementById('btn-cancel-modal').addEventListener('click', closeModal);
    document.getElementById('modalBackdrop').addEventListener('click', closeModal);

    function renderAvailableBlocks() {
        const blocks = Store.getBlocks();
        availableContainer.innerHTML = blocks.map(b => `
            <button class="border border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white text-xs font-medium px-3 py-1.5 rounded transition btn-add-to-page" data-id="${b.id}">
                <i class="bi bi-plus-circle mr-1"></i>${b.name}
            </button>
        `).join('');

        availableContainer.querySelectorAll('.btn-add-to-page').forEach(btn => {
            btn.addEventListener('click', () => {
                const template = Store.getBlocks().find(b => b.id === btn.dataset.id);
                if (template) {
                    const instances = Store.getPageInstances();
                    instances.push({
                        instanceId: 'inst-' + Date.now() + Math.random().toString(36).substr(2, 5),
                        name: template.name,
                        html: template.html,
                        css: template.css || ''
                    });
                    Store.savePageInstances(instances);
                    renderPage();
                }
            });
        });
    }

    function renderPage() {
        const instances = Store.getPageInstances();

        if (instances.length === 0) {
            stackContainer.innerHTML = `<div class="bg-slate-50 border border-slate-200 rounded p-4 text-center text-slate-400 text-xs">Your page is empty. Click any block above to add it.</div>`;
            livePreview.innerHTML = `<div class="flex h-full items-center justify-center text-slate-400 text-sm">Empty Page Preview</div>`;
            pageStyles.textContent = '';
            return;
        }

        stackContainer.innerHTML = instances.map((inst, idx) => `
            <div class="page-stack-item" data-index="${idx}">
                <div class="flex items-center gap-2">
                    <i class="bi bi-grip-vertical text-slate-400"></i>
                    <span class="font-semibold text-sm text-slate-800">${inst.name}</span>
                </div>
                <div class="flex items-center gap-1">
                    <button class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs disabled:opacity-40 btn-move-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up"><i class="bi bi-arrow-up"></i></button>
                    <button class="border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs disabled:opacity-40 btn-move-down" data-idx="${idx}" ${idx === instances.length - 1 ? 'disabled' : ''} title="Move Down"><i class="bi bi-arrow-down"></i></button>
                    <button class="border border-blue-300 bg-white hover:bg-blue-50 text-blue-600 px-2 py-1 rounded text-xs btn-edit-inst" data-idx="${idx}" title="Edit Content"><i class="bi bi-pencil"></i></button>
                    <button class="border border-red-300 bg-white hover:bg-red-50 text-red-600 px-2 py-1 rounded text-xs btn-remove-inst" data-idx="${idx}" title="Remove"><i class="bi bi-x-lg"></i></button>
                </div>
            </div>
        `).join('');

        livePreview.innerHTML = instances.map(inst => inst.html).join('\n');
        pageStyles.textContent = instances.map(inst => inst.css).join('\n');

        stackContainer.querySelectorAll('.btn-move-up').forEach(btn => {
            btn.addEventListener('click', () => moveInstance(parseInt(btn.dataset.idx), -1));
        });
        stackContainer.querySelectorAll('.btn-move-down').forEach(btn => {
            btn.addEventListener('click', () => moveInstance(parseInt(btn.dataset.idx), 1));
        });
        stackContainer.querySelectorAll('.btn-remove-inst').forEach(btn => {
            btn.addEventListener('click', () => {
                const list = Store.getPageInstances();
                list.splice(parseInt(btn.dataset.idx), 1);
                Store.savePageInstances(list);
                renderPage();
            });
        });
        stackContainer.querySelectorAll('.btn-edit-inst').forEach(btn => {
            btn.addEventListener('click', () => openInstanceEditor(parseInt(btn.dataset.idx)));
        });
    }

    function moveInstance(index, direction) {
        const list = Store.getPageInstances();
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= list.length) return;
        const temp = list[index];
        list[index] = list[targetIndex];
        list[targetIndex] = temp;
        Store.savePageInstances(list);
        renderPage();
    }

    new Sortable(stackContainer, {
        animation: 150,
        handle: '.bi-grip-vertical',
        onEnd: (evt) => {
            const list = Store.getPageInstances();
            const [movedItem] = list.splice(evt.oldIndex, 1);
            list.splice(evt.newIndex, 0, movedItem);
            Store.savePageInstances(list);
            renderPage();
        }
    });

    function openInstanceEditor(index) {
        editingInstanceIndex = index;
        const instances = Store.getPageInstances();
        const inst = instances[index];
        const container = document.getElementById('instance-fields-container');
        container.innerHTML = '';

        const parser = new DOMParser();
        const doc = parser.parseFromString(inst.html, 'text/html');
        const editableNodes = doc.body.querySelectorAll('h1, h2, h3, h4, h5, p, a, button, img');

        editableNodes.forEach((node, nodeIdx) => {
            if (node.tagName === 'IMG') {
                container.innerHTML += `
                    <div class="bg-slate-50 p-3 rounded border border-slate-200">
                        <label class="block text-xs font-bold text-blue-600 mb-1">Image #${nodeIdx + 1} (URL)</label>
                        <input type="text" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs inst-field" data-node-idx="${nodeIdx}" data-type="img" value="${node.getAttribute('src') || ''}">
                    </div>
                `;
            } else if (node.innerText.trim().length > 0) {
                container.innerHTML += `
                    <div class="bg-slate-50 p-3 rounded border border-slate-200">
                        <label class="block text-xs font-bold text-slate-700 mb-1">Text (&lt;${node.tagName.toLowerCase()}&gt;)</label>
                        <input type="text" class="w-full border border-slate-300 rounded px-2.5 py-1.5 text-xs inst-field" data-node-idx="${nodeIdx}" data-type="text" value="${node.innerText.trim().replace(/"/g, '&quot;')}">
                    </div>
                `;
            }
        });

        modal.classList.remove('hidden');
    }

    document.getElementById('btn-save-instance').addEventListener('click', () => {
        if (editingInstanceIndex === null) return;
        const instances = Store.getPageInstances();
        const inst = instances[editingInstanceIndex];

        const parser = new DOMParser();
        const doc = parser.parseFromString(inst.html, 'text/html');
        const editableNodes = doc.body.querySelectorAll('h1, h2, h3, h4, h5, p, a, button, img');

        document.querySelectorAll('.inst-field').forEach(input => {
            const node = editableNodes[parseInt(input.dataset.nodeIdx)];
            if (!node) return;
            if (input.dataset.type === 'img') {
                node.setAttribute('src', input.value);
            } else {
                node.innerText = input.value;
            }
        });

        inst.html = doc.body.innerHTML;
        Store.savePageInstances(instances);
        renderPage();
        closeModal();
    });

    document.getElementById('btn-clear-page').addEventListener('click', () => {
        if (confirm('Remove all blocks from this page?')) {
            Store.savePageInstances([]);
            renderPage();
        }
    });

    document.getElementById('btn-export-html').addEventListener('click', () => {
        const title = document.getElementById('page-title-input').value.trim() || 'Exported Page';
        const instances = Store.getPageInstances();
        const combinedHtml = instances.map(i => i.html).join('\n\n');
        const combinedCss = instances.map(i => i.css).filter(Boolean).join('\n');

        const fullDocument = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
    <script src="https://cdn.tailwindcss.com"><\/script>
    ${combinedCss ? `<style>
${combinedCss}
    </style>` : ''}
</head>
<body>
${combinedHtml}
</body>
</html>`;

        const blob = new Blob([fullDocument], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`;
        a.click();
        URL.revokeObjectURL(url);
    });

    renderAvailableBlocks();
    renderPage();
}

function formatHTML(html) {
    return html.replace(/></g, '>\n<').trim();
}
