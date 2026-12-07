'use client';
import { useEffect, useMemo, useRef, useState } from 'react';

/** Download rows as a CSV file (Excel opens it). Values are quoted; a BOM keeps non-English text readable. */
export function downloadCsv(name, head, rows) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const body = [head, ...rows].map((r) => r.map(q).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Table with search, status filter, Select All, bulk bar, per-row Edit / Delete / Active switch and CSV export.
 * cols: [{ h, cell(row), l }]   csv: { name, head: [...], row(r) => [...] }
 */
export default function Grid({
  rows, cols, noun, statuses, searchText, isActive, onToggle, onEdit, onDelete, bulk, empty, csv,
  extra, activeLabel = 'Active', inactiveLabel = 'Inactive', onExported,
}) {
  const blocking = inactiveLabel === 'Blocked';
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const [sel, setSel] = useState(() => new Set());
  const allRef = useRef(null);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => (st === 'all' || r.status === st) && (!t || searchText(r).toLowerCase().includes(t)));
  }, [rows, q, st, searchText]);
  const ids = useMemo(() => new Set(shown.map((r) => r.id)), [shown]);
  useEffect(() => { setSel((s) => { const n = new Set([...s].filter((i) => ids.has(i))); return n.size === s.size ? s : n; }); }, [ids]);
  const picked = shown.filter((r) => sel.has(r.id));
  const allOn = shown.length > 0 && picked.length === shown.length;
  const some = picked.length > 0 && !allOn;
  useEffect(() => { if (allRef.current) allRef.current.indeterminate = some; }, [some, shown.length]);
  const one = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const all = () => setSel(allOn ? new Set() : new Set(shown.map((r) => r.id)));
  const clear = () => setSel(new Set());

  const exportNow = () => {
    const list = picked.length ? picked : shown;
    if (!list.length) return;
    downloadCsv(`${csv.name}-${new Date().toISOString().slice(0, 10)}.csv`, csv.head, list.map(csv.row));
    onExported && onExported(list.length, picked.length > 0);
  };

  return (
    <>
      <div className="pm-tools wc-tools">
        <input className="wm-in" placeholder={`Search ${noun}s`} aria-label={`Search ${noun}s`} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="wm-in" aria-label="Filter by status" value={st} onChange={(e) => setSt(e.target.value)}>
          <option value="all">All status</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
        </select>
        {csv && (
          <button type="button" className="wm-btn" onClick={exportNow} disabled={!shown.length}
            title="Download as CSV (opens in Excel). Selected rows only, or all rows shown if none are selected.">
            Export CSV{picked.length ? ` (${picked.length})` : ''}
          </button>
        )}
      </div>
      <label className="wm-sw" style={{ marginBottom: 8 }}>
        <input type="checkbox" className="pm-ck" style={{ position: 'static', opacity: 1, width: 18, height: 18 }}
          checked={allOn} onChange={all} disabled={!shown.length} aria-label={`Select all ${noun}s`} />
        <span>Select all ({shown.length})</span>
      </label>
      {picked.length > 0 && (
        <div className="pm-bulk" role="toolbar" aria-label="Bulk actions">
          <b>{picked.length} selected</b>
          <button type="button" className="wm-btn sm" onClick={() => { bulk.activate(picked); clear(); }}>{blocking ? 'Unblock' : 'Activate'}</button>
          <button type="button" className="wm-btn sm" onClick={() => { bulk.deactivate(picked); clear(); }}>{blocking ? 'Block' : 'Deactivate'}</button>
          <button type="button" className="wm-btn sm danger" onClick={() => bulk.del(picked, clear)}>Delete</button>
          <button type="button" className="wm-btn sm" onClick={clear}>Clear</button>
        </div>
      )}
      <div className="pm-tw">
        <table>
          <thead>
            <tr>
              <th><input ref={allRef} type="checkbox" className="pm-ck" checked={allOn} onChange={all} disabled={!shown.length} aria-label={`Select all ${noun}s`} /></th>
              {cols.map((c) => <th key={c.h}>{c.h}</th>)}
              <th>{blocking ? 'Access' : 'Active'}</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const on = isActive(r);
              return (
                <tr key={r.id} className={(sel.has(r.id) ? 'sel ' : '') + (on ? '' : 'off')}>
                  <td><input type="checkbox" className="pm-ck" checked={sel.has(r.id)} onChange={() => one(r.id)} aria-label={`Select ${noun}`} /></td>
                  {cols.map((c) => <td key={c.h} data-l={c.l || c.h}>{c.cell(r)}</td>)}
                  <td data-l="Access">
                    <label className="wm-sw" title={on ? `${activeLabel}: click to change` : `${inactiveLabel}: click to change`}>
                      <input type="checkbox" checked={on} onChange={() => onToggle(r)} aria-label={`${on ? 'Turn off' : 'Turn on'} ${noun}`} /><i />
                      <span>{on ? activeLabel : inactiveLabel}</span>
                    </label>
                  </td>
                  <td>
                    <div className="pm-act">
                      {extra && extra(r)}
                      <button type="button" className="wm-btn sm" onClick={() => onEdit(r)}>Edit</button>
                      <button type="button" className="wm-btn sm danger" onClick={() => onDelete(r)}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!shown.length && <tr><td colSpan={cols.length + 3}><div className="wm-empty">{rows.length ? `No ${noun}s match your filters.` : empty}</div></td></tr>}
          </tbody>
        </table>
      </div>
      <div className="pm-foot"><span /><span>Showing {shown.length} of {rows.length}</span></div>
    </>
  );
}
