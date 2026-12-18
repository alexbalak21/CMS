/** MiniCMS Phase 1 - Router Manager */
document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);
    const TYPES = { page: 'Page', redirect_301: '301 redirect', redirect_302: '302 redirect' };

    const pageOptions = (selected) => Store.getPages().map((p) => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.title)}${p.publishedVersion ? '' : ' (not published)'}</option>`).join('');

    function render() {
        $('new-page').innerHTML = pageOptions();
        const routes = Store.getRoutes().sort((a, b) => a.path.localeCompare(b.path));
        $('route-rows').innerHTML = routes.length ? routes.map((r) => `
            <tr data-id="${esc(r.id)}" class="${r.active ? '' : 'opacity-60'}">
                <td class="px-3 py-2"><input data-f="path" value="${esc(r.path)}" class="w-full border border-slate-200 rounded px-2 py-1 font-mono text-xs"></td>
                <td class="px-3 py-2"><select data-f="type" class="border border-slate-200 rounded px-1.5 py-1 text-xs bg-white">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${r.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
                <td class="px-3 py-2">${r.type === 'page'
                    ? `<select data-f="pageId" class="w-full border border-slate-200 rounded px-1.5 py-1 text-xs bg-white">${pageOptions(r.pageId)}</select>`
                    : `<input data-f="target" value="${esc(r.target)}" class="w-full border border-slate-200 rounded px-2 py-1 text-xs">`}</td>
                <td class="px-3 py-2"><input type="checkbox" data-f="active" ${r.active ? 'checked' : ''}></td>
                <td class="px-3 py-2 whitespace-nowrap text-right">
                    <a href="site.html?path=${encodeURIComponent(r.path)}" target="_blank" class="text-xs text-blue-600 hover:underline mr-3">Open</a>
                    <button data-del class="text-red-500 hover:text-red-700 text-xs"><i class="bi bi-trash"></i></button>
                </td>
            </tr>`).join('')
            : '<tr><td colspan="5" class="px-3 py-6 text-center text-slate-400 text-sm">No routes yet. Add one above, or publish a page and choose a URL.</td></tr>';
    }

    // add form
    $('new-type').addEventListener('change', () => {
        const isPage = $('new-type').value === 'page';
        $('new-page').classList.toggle('hidden', !isPage);
        $('new-target').classList.toggle('hidden', isPage);
        $('new-target-label').textContent = isPage ? 'Page' : 'Redirect to';
    });
    $('btn-add').addEventListener('click', () => {
        const res = Router.add({ path: $('new-path').value, type: $('new-type').value, pageId: $('new-page').value, target: $('new-target').value });
        if (res.error) return Ui.toast(res.error, 'error');
        $('new-path').value = ''; $('new-target').value = '';
        render();
        Ui.toast(`Added ${res.route.path}.`, 'ok');
        if (res.route.type === 'page') {
            const p = Store.getPage(res.route.pageId);
            if (p && !p.publishedVersion) Ui.toast('That page is not published yet, so the URL will return 404 until you publish it.');
        }
    });

    // edit in place
    $('route-rows').addEventListener('change', (e) => {
        const f = e.target.dataset.f;
        const tr = e.target.closest('tr');
        if (!f || !tr) return;
        const routes = Store.getRoutes();
        const r = routes.find((x) => x.id === tr.dataset.id);
        if (!r) return;
        if (f === 'path') {
            const v = Router.validate(e.target.value);
            if (v.error) { Ui.toast(v.error, 'error'); return render(); }
            if (v.path === r.path) return render();
            if (routes.some((x) => x.path === v.path)) { Ui.toast(`A route for ${v.path} already exists.`, 'error'); return render(); }
            const old = r.path;
            const wasLive = r.active && r.type === 'page';
            r.path = v.path;
            if (wasLive && $('auto-301').checked) routes.push({ id: uid('rt'), path: old, type: 'redirect_301', pageId: null, target: v.path, active: true });
            Ui.toast(wasLive && $('auto-301').checked ? `Renamed. ${old} now redirects (301) to ${v.path}.` : 'Route renamed.', 'ok');
        }
        if (f === 'type') {
            r.type = e.target.value;
            if (r.type === 'page') { r.pageId = Store.getPages()[0] ? Store.getPages()[0].id : null; r.target = ''; if (!r.pageId) { Ui.toast('Create a page first.', 'error'); return render(); } }
            else { r.pageId = null; r.target = r.target || '/'; }
        }
        if (f === 'pageId') r.pageId = e.target.value;
        if (f === 'target') {
            if (!Router.validTarget(e.target.value)) { Ui.toast('Redirect target must start with "/" or "http(s)://".', 'error'); return render(); }
            r.target = e.target.value.trim();
        }
        if (f === 'active') r.active = e.target.checked;
        Store.saveRoutes(routes);
        render();
    });
    $('route-rows').addEventListener('click', async (e) => {
        if (!e.target.closest('[data-del]')) return;
        const id = e.target.closest('tr').dataset.id;
        const r = Store.getRoutes().find((x) => x.id === id);
        if (r && await Ui.confirm('Delete route', `Delete ${r.path}? The URL will return 404.`)) { Store.saveRoutes(Store.getRoutes().filter((x) => x.id !== id)); render(); }
    });

    $('btn-backup').addEventListener('click', () => IO.download(`minicms-backup-${now().slice(0, 10)}.json`, JSON.stringify(IO.exportSite(), null, 2)));
    $('btn-import').addEventListener('click', async () => { if (await IO.importFromPicker()) render(); });

    render();
});
