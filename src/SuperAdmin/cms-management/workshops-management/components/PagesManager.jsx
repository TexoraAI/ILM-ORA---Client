'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCms } from '../context/CmsContext';
import { useDataStore, slugify, uniqueSlug } from '../context/DataStore';
import { sectionById } from '../data/cmsSchema';
import Collapse from './Collapse';

/**
 * Pages Management (all in the Page Sections tab):
 * add / edit / delete / activate-deactivate / select all / bulk actions.
 *
 * LOCAL ONLY: custom pages live in this browser's localStorage (key below).
 * They are NOT part of the CMS draft/publish content, so nothing here can publish or expose data.
 * Built-in sections can be shown/hidden and edited, but never deleted (they belong to the public page).
 */
const KEY = 'ilm_wm_pages';
export const PAGE_TYPES = ['Landing page', 'Info page', 'Campaign', 'Other'];

const load = () => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
};

export default function PagesManager() {
  const cms = useCms();
  const { openDrawer, toast, addAudit } = useDataStore();
  const { draft } = cms;

  const [pages, setPages] = useState([]);
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [kind, setKind] = useState('all');
  const [sel, setSel] = useState(() => new Set());
  const allRef = useRef(null);
  const allRef2 = useRef(null);

  useEffect(() => { setPages(load()); setReady(true); }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(pages)); } catch { toast('Browser storage full: could not save pages.'); }
  }, [pages, ready, toast]);

  const rows = useMemo(() => [
    ...draft.order.map((id) => {
      const x = sectionById(id);
      return { id, kind: 'builtin', title: x.name, slug: id, type: x.group, desc: x.desc, active: draft.sections[id].enabled };
    }),
    ...pages.map((p) => ({ id: p.id, kind: 'custom', title: p.title, slug: p.slug, type: p.type, desc: p.desc, active: p.active })),
  ], [draft, pages]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) =>
      (kind === 'all' || r.kind === kind) &&
      (status === 'all' || (status === 'active') === r.active) &&
      (!t || r.title.toLowerCase().includes(t) || r.slug.toLowerCase().includes(t))
    );
  }, [rows, q, status, kind]);

  // drop selections that no longer exist / are filtered out
  const shownIds = useMemo(() => new Set(shown.map((r) => r.id)), [shown]);
  const picked = useMemo(() => shown.filter((r) => sel.has(r.id)), [shown, sel]);
  const allOn = shown.length > 0 && picked.length === shown.length;
  const some = picked.length > 0 && !allOn;
  useEffect(() => {
    [allRef.current, allRef2.current].forEach((el) => { if (el) el.indeterminate = some; });
  }, [some, shown.length]);
  useEffect(() => {
    setSel((s) => { const n = new Set([...s].filter((id) => shownIds.has(id))); return n.size === s.size ? s : n; });
  }, [shownIds]);

  const toggleOne = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleAll = () => setSel(allOn ? new Set() : new Set(shown.map((r) => r.id)));
  const clear = () => setSel(new Set());

  /* ---- activate / deactivate ---- */
  const setActive = useCallback((list, v) => {
    const b = list.filter((r) => r.kind === 'builtin'), c = new Set(list.filter((r) => r.kind === 'custom').map((r) => r.id));
    b.forEach((r) => cms.toggleSection(r.id, v));
    if (c.size) setPages((p) => p.map((x) => (c.has(x.id) ? { ...x, active: v } : x)));
  }, [cms]);
  const flip = (r) => {
    setActive([r], !r.active);
    addAudit(r.active ? 'Deactivated page' : 'Activated page', r.title);
  };
  const bulkActive = (v) => {
    const list = picked.filter((r) => r.active !== v);
    if (!list.length) return toast(`Selected pages are already ${v ? 'active' : 'inactive'}.`);
    setActive(list, v);
    addAudit(`${v ? 'Activated' : 'Deactivated'} ${list.length} pages`, 'Pages Management');
    toast(`${list.length} page(s) ${v ? 'activated' : 'deactivated'}.${list.some((r) => r.kind === 'builtin') ? ' Built-in sections are in your draft: Save draft to keep.' : ''}`);
  };

  /* ---- delete (custom pages only) ---- */
  const del = (list) => {
    const ids = new Set(list.map((r) => r.id));
    setPages((p) => p.filter((x) => !ids.has(x.id)));
    setSel((s) => new Set([...s].filter((id) => !ids.has(id))));
    addAudit(list.length === 1 ? 'Deleted page' : `Deleted ${list.length} pages`, list.length === 1 ? list[0].title : 'Pages Management');
    toast(`${list.length} page(s) deleted.`);
  };
  const askDelete = (list) => {
    const mine = list.filter((r) => r.kind === 'custom');
    const skipped = list.length - mine.length;
    if (!mine.length) return toast('Built-in sections cannot be deleted. You can hide them instead.');
    cms.confirm(
      mine.length === 1 ? `Delete "${mine[0].title}"?` : `Delete ${mine.length} pages?`,
      `This removes ${mine.length === 1 ? 'the page' : 'these pages'} from this browser only. This cannot be undone.` +
        (skipped ? ` ${skipped} built-in section(s) in your selection will be kept.` : ''),
      'Delete', () => del(mine));
  };

  /* ---- add / edit (uses the resizable drawer) ---- */
  const form = (p) => [
    ['Page title', p?.title || '', 'text', '', 1],
    ['Slug (URL name, blank = from title)', p?.slug || '', 'text', '', 0, p ? 1 : 0],
    ['Type', p?.type || PAGE_TYPES[0], 'select', PAGE_TYPES],
    ['Description', p?.desc || '', 'textarea'],
    ['Status', p ? (p.active ? 'Active' : 'Inactive') : 'Active', 'select', ['Active', 'Inactive']],
  ];
  const addPage = () => openDrawer({
    title: 'Add new page', intro: 'Saved in this browser only. It is not published anywhere.', btn: 'Add page', fields: form(),
    onSubmit: (v) => {
      const title = v[0].trim();
      if (!title) return toast('Page title is required.');
      const slug = uniqueSlug(v[1] || title, rows.map((r) => r.slug)) ;
      const p = { id: 'pg' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), title, slug, type: v[2], desc: v[3].trim(), active: v[4] === 'Active', at: Date.now() };
      setPages((a) => [p, ...a]);
      addAudit('Added page', title);
      toast(`"${title}" added.`);
    },
  });
  const edit = (r) => {
    if (r.kind === 'builtin') {
      cms.setSel(r.id);
      window.dispatchEvent(new CustomEvent('wm-open', { detail: 'editor' }));
      toast(`Editing "${r.title}" below.`);
      setTimeout(() => document.getElementById('wm-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
      return;
    }
    const p = pages.find((x) => x.id === r.id);
    openDrawer({
      title: `Edit page: ${p.title}`, btn: 'Save changes', fields: form(p),
      onSubmit: (v) => {
        const title = v[0].trim();
        if (!title) return toast('Page title is required.');
        setPages((a) => a.map((x) => (x.id === p.id ? { ...x, title, type: v[2], desc: v[3].trim(), active: v[4] === 'Active' } : x)));
        addAudit('Edited page', title);
        toast('Page updated.');
      },
    });
  };

  const nCustom = pages.length, nOn = rows.filter((r) => r.active).length;
  const Check = ({ r }) => (
    <input type="checkbox" className="pm-ck" checked={sel.has(r.id)} onChange={() => toggleOne(r.id)} aria-label={`Select ${r.title}`} />
  );

  return (
    <Collapse id="pages" htmlId="wm-pages" className="pm" title="Manage pages" badge={rows.length}
      sub={`${nOn} active · ${nCustom} custom · add, edit, delete, activate, bulk actions`}
      actions={<button type="button" className="wm-btn primary" onClick={addPage}>+ Add page</button>}>
      <div className="pm-tools">
        <input className="wm-in" placeholder="Search pages" aria-label="Search pages" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="wm-in" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All status</option><option value="active">Active</option><option value="inactive">Inactive</option>
        </select>
        <select className="wm-in" aria-label="Filter by kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          <option value="all">All pages</option><option value="builtin">Built-in sections</option><option value="custom">Custom pages</option>
        </select>
      </div>

      <label className="wm-sw" style={{ marginBottom: 8 }}>
        <input ref={allRef2} type="checkbox" className="pm-ck" style={{ position: 'static', opacity: 1, width: 18, height: 18 }}
          checked={allOn} onChange={toggleAll} disabled={!shown.length} aria-label="Select all pages" />
        <span>Select all ({shown.length})</span>
      </label>

      {picked.length > 0 && (
        <div className="pm-bulk" role="toolbar" aria-label="Bulk actions">
          <b>{picked.length} selected</b>
          <button type="button" className="wm-btn sm" onClick={() => bulkActive(true)}>Activate</button>
          <button type="button" className="wm-btn sm" onClick={() => bulkActive(false)}>Deactivate</button>
          <button type="button" className="wm-btn sm danger" onClick={() => askDelete(picked)}>Delete</button>
          <button type="button" className="wm-btn sm" onClick={clear}>Clear</button>
        </div>
      )}

      <div className="pm-tw">
        <table>
          <thead>
            <tr>
              <th><input ref={allRef} type="checkbox" className="pm-ck" checked={allOn} onChange={toggleAll} disabled={!shown.length} aria-label="Select all pages" /></th>
              <th>Page</th><th>Type</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className={(sel.has(r.id) ? 'sel ' : '') + (r.active ? '' : 'off')}>
                <td><Check r={r} /></td>
                <td>
                  <span className="pm-name">{r.title}</span>
                  <span className="pm-slug">/{r.slug}</span>
                </td>
                <td data-l="Type"><span className={'b ' + (r.kind === 'builtin' ? 'b-n' : 'b-p')}>{r.kind === 'builtin' ? 'Built-in' : 'Custom'}</span>{' '}
                  <span className="wm-help" style={{ display: 'inline' }}>{r.type}</span></td>
                <td data-l="Status">
                  <label className="wm-sw" title={r.active ? 'Active: click to deactivate' : 'Inactive: click to activate'}>
                    <input type="checkbox" checked={r.active} onChange={() => flip(r)} aria-label={`${r.active ? 'Deactivate' : 'Activate'} ${r.title}`} /><i />
                    <span>{r.active ? 'Active' : 'Inactive'}</span>
                  </label>
                </td>
                <td>
                  <div className="pm-act">
                    <button type="button" className="wm-btn sm" onClick={() => edit(r)}>Edit</button>
                    <button type="button" className="wm-btn sm danger" onClick={() => askDelete([r])} disabled={r.kind === 'builtin'}
                      title={r.kind === 'builtin' ? 'Built-in sections cannot be deleted. Deactivate instead.' : 'Delete page'}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={5}><div className="wm-empty">{rows.length ? 'No pages match your filters.' : 'No pages yet.'}</div></td></tr>}
          </tbody>
        </table>
      </div>
      <div className="pm-foot">
        <span>Custom pages are saved only in this browser and are never published. Built-in show/hide goes into your draft (use Save draft).</span>
        <span>Showing {shown.length} of {rows.length}</span>
      </div>
    </Collapse>
  );
}
