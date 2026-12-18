/**
 * MiniCMS MVP - Core Logic (Block Builder & Page Builder)
 * Uses localStorage to persist blocks and page state between views.
 */

const STORAGE_KEYS = {
    BLOCKS: 'minicms_blocks_library',
    PAGE: 'minicms_current_page'
};

// ============================================================================
// 1. PREBUILT STARTER BLOCKS
// ============================================================================
const STARTER_BLOCKS = [
    {
        id: 'starter-hero',
        name: 'Hero Banner',
        html: `<section class="py-5 text-center bg-primary text-white">
  <div class="container py-4">
    <h1 class="display-4 fw-bold">Welcome to Our Website</h1>
    <p class="lead mb-4">Build modern, responsive pages without writing a single line of code using our intuitive CMS.</p>
    <a href="#" class="btn btn-light btn-lg px-4 fw-semibold">Get Started</a>
  </div>
</section>`,
        css: ''
    },
    {
        id: 'starter-features',
        name: '3-Column Feature Cards',
        html: `<section class="py-5 bg-white">
  <div class="container">
    <h2 class="text-center fw-bold mb-5">Our Key Features</h2>
    <div class="row g-4">
      <div class="col-md-4">
        <div class="card h-100 shadow-sm border-0">
          <img src="https://placehold.co/600x400?text=Feature+1" class="card-img-top" alt="Feature 1">
          <div class="card-body">
            <h5 class="card-title fw-bold">Fast & Simple</h5>
            <p class="card-text text-muted">Assemble reusable sections in clicks and publish right away.</p>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card h-100 shadow-sm border-0">
          <img src="https://placehold.co/600x400?text=Feature+2" class="card-img-top" alt="Feature 2">
          <div class="card-body">
            <h5 class="card-title fw-bold">100% Responsive</h5>
            <p class="card-text text-muted">Pages automatically adapt across mobile, tablet, and desktop screens.</p>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card h-100 shadow-sm border-0">
          <img src="https://placehold.co/600x400?text=Feature+3" class="card-img-top" alt="Feature 3">
          <div class="card-body">
            <h5 class="card-title fw-bold">Clean Export</h5>
            <p class="card-text text-muted">Download standalone HTML5 files powered by Bootstrap 5.</p>
          </div>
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
        html: `<section class="py-5 bg-dark text-white">
  <div class="container d-flex flex-column flex-md-row align-items-center justify-content-between">
    <div class="mb-3 mb-md-0">
      <h3 class="fw-bold mb-1">Ready to launch your project?</h3>
      <p class="mb-0 text-white-50">Contact our team today for a personalized walkthrough.</p>
    </div>
    <a href="#" class="btn btn-warning btn-lg fw-bold">Contact Us</a>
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

    const COMPONENT_TEMPLATES = {
        section: `<section class="py-4"><div class="container"><div class="row g-3"><div class="col-md-6"><p>Left column content</p></div><div class="col-md-6"><p>Right column content</p></div></div></div></section>`,
        heading: `<h2 class="fw-bold my-2">New Heading</h2>`,
        paragraph: `<p class="text-muted my-2">Click this paragraph to edit its text and alignment.</p>`,
        image: `<img src="https://placehold.co/800x400?text=Sample+Image" class="img-fluid rounded my-2" alt="Sample Image">`,
        button: `<a href="#" class="btn btn-primary my-2">Click Here</a>`,
        card: `<div class="card my-2" style="max-width: 22rem;"><img src="https://placehold.co/400x250?text=Card+Image" class="card-img-top" alt="Card"><div class="card-body"><h5 class="card-title">Card Title</h5><p class="card-text">Short card description text.</p><a href="#" class="btn btn-outline-primary btn-sm">Learn More</a></div></div>`
    };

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
        const elements = visualCanvas.querySelectorAll('section, div.container, div.row, div[class*="col"], h1, h2, h3, h4, p, a, button, img, div.card');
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
            <div class="mb-2">
                <span class="badge bg-primary mb-2">Tag: &lt;${el.tagName.toLowerCase()}&gt;</span>
            </div>
        `;

        if (isImg) {
            html += `
                <div class="mb-2">
                    <label class="form-label small fw-bold">Image URL</label>
                    <input type="text" id="prop-src" class="form-control form-control-sm" value="${el.getAttribute('src') || ''}">
                </div>
            `;
        } else {
            html += `
                <div class="mb-2">
                    <label class="form-label small fw-bold">Text Content</label>
                    <textarea id="prop-text" class="form-control form-control-sm" rows="2">${el.innerText}</textarea>
                </div>
            `;
        }

        if (isLink) {
            html += `
                <div class="mb-2">
                    <label class="form-label small fw-bold">Link URL (href)</label>
                    <input type="text" id="prop-href" class="form-control form-control-sm" value="${el.getAttribute('href') || '#'}">
                </div>
            `;
        }

        html += `
            <div class="mb-2">
                <label class="form-label small fw-bold">Text Alignment</label>
                <select id="prop-align" class="form-select form-select-sm">
                    <option value="">Default</option>
                    <option value="text-start">Left</option>
                    <option value="text-center">Center</option>
                    <option value="text-end">Right</option>
                </select>
            </div>
            <div class="mb-2">
                <label class="form-label small fw-bold">Background Color</label>
                <select id="prop-bg" class="form-select form-select-sm">
                    <option value="">Transparent</option>
                    <option value="bg-light text-dark">Light Gray</option>
                    <option value="bg-dark text-white">Dark</option>
                    <option value="bg-primary text-white">Primary Blue</option>
                    <option value="bg-success text-white">Success Green</option>
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label small fw-bold">Padding</label>
                <select id="prop-pad" class="form-select form-select-sm">
                    <option value="">None</option>
                    <option value="p-2">Small (p-2)</option>
                    <option value="p-4">Medium (p-4)</option>
                    <option value="py-5">Large Vertical (py-5)</option>
                </select>
            </div>
            <button id="btn-del-el" class="btn btn-outline-danger btn-sm w-100">
                <i class="bi bi-trash me-1"></i>Remove Element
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
            el.classList.remove('text-start', 'text-center', 'text-end');
            if (e.target.value) el.classList.add(e.target.value);
            syncFromVisual();
        });

        document.getElementById('prop-bg').addEventListener('change', (e) => {
            el.classList.remove('bg-light', 'bg-dark', 'bg-primary', 'bg-success', 'text-dark', 'text-white');
            if (e.target.value) el.classList.add(...e.target.value.split(' '));
            syncFromVisual();
        });

        document.getElementById('prop-pad').addEventListener('change', (e) => {
            el.classList.remove('p-2', 'p-4', 'py-5');
            if (e.target.value) el.classList.add(e.target.value);
            syncFromVisual();
        });

        document.getElementById('btn-del-el').addEventListener('click', () => {
            el.remove();
            inspector.innerHTML = '<p class="text-muted small">Element removed.</p>';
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

    document.querySelectorAll('[data-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('[data-view]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            previewEl.className = `preview-canvas view-${btn.dataset.view}`;
        });
    });

    function refreshLibraryUI() {
        const blocks = Store.getBlocks();
        document.getElementById('lib-count').textContent = blocks.length;
        const list = document.getElementById('library-list');
        list.innerHTML = blocks.map(b => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <div class="fw-bold">${b.name}</div>
                    <small class="text-muted">ID: ${b.id}</small>
                </div>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-primary btn-load-block" data-id="${b.id}">Load</button>
                    <button class="btn btn-outline-danger btn-del-block" data-id="${b.id}"><i class="bi bi-trash"></i></button>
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
                    bootstrap.Offcanvas.getInstance(document.getElementById('libraryDrawer')).hide();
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
        codeHtml.value = `<section class="py-5">
  <div class="container">
    <h2>New Block</h2>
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
    let editingInstanceIndex = null;

    function renderAvailableBlocks() {
        const blocks = Store.getBlocks();
        availableContainer.innerHTML = blocks.map(b => `
            <button class="btn btn-outline-primary btn-sm btn-add-to-page" data-id="${b.id}">
                <i class="bi bi-plus-circle me-1"></i>${b.name}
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
            stackContainer.innerHTML = `<div class="alert alert-light border text-center text-muted small">Your page is empty. Click any block above to add it.</div>`;
            livePreview.innerHTML = `<div class="d-flex h-100 align-items-center justify-content-center text-muted">Empty Page Preview</div>`;
            pageStyles.textContent = '';
            return;
        }

        stackContainer.innerHTML = instances.map((inst, idx) => `
            <div class="page-stack-item" data-index="${idx}">
                <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-grip-vertical text-muted"></i>
                    <span class="fw-semibold">${inst.name}</span>
                </div>
                <div class="btn-group btn-group-sm">
                    <button class="btn btn-outline-secondary btn-move-up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Up"><i class="bi bi-arrow-up"></i></button>
                    <button class="btn btn-outline-secondary btn-move-down" data-idx="${idx}" ${idx === instances.length - 1 ? 'disabled' : ''} title="Move Down"><i class="bi bi-arrow-down"></i></button>
                    <button class="btn btn-outline-primary btn-edit-inst" data-idx="${idx}" title="Edit Content"><i class="bi bi-pencil"></i></button>
                    <button class="btn btn-outline-danger btn-remove-inst" data-idx="${idx}" title="Remove"><i class="bi bi-x-lg"></i></button>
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
                    <div>
                        <label class="form-label small fw-bold">Image #${nodeIdx + 1} (URL)</label>
                        <input type="text" class="form-control form-control-sm inst-field" data-node-idx="${nodeIdx}" data-type="img" value="${node.getAttribute('src') || ''}">
                    </div>
                `;
            } else if (node.innerText.trim().length > 0) {
                container.innerHTML += `
                    <div>
                        <label class="form-label small fw-bold">Text (&lt;${node.tagName.toLowerCase()}&gt;)</label>
                        <input type="text" class="form-control form-control-sm inst-field" data-node-idx="${nodeIdx}" data-type="text" value="${node.innerText.trim().replace(/"/g, '&quot;')}">
                    </div>
                `;
            }
        });

        const modal = new bootstrap.Modal(document.getElementById('instanceEditorModal'));
        modal.show();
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
        bootstrap.Modal.getInstance(document.getElementById('instanceEditorModal')).hide();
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
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
${combinedCss}
    </style>
</head>
<body>
${combinedHtml}
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"><\/script>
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
