'use client';
import { useEffect, useRef, useState } from 'react';
import { useDataStore } from '../context/DataStore';

/**
 * Field tuple: [label, value, type, options, required, disabled, custom, placeholder]
 * type: 'text' | 'number' | 'date' | 'select' | 'textarea' | 'file'
 * custom=true on a select adds an "Other (custom)..." option that shows a text box.
 */
const CUSTOM = '__custom__';
function SelectField({ f, i }) {
  const opts = f[3] || [], cur = f[1] ?? '';
  const known = !f[6] || cur === '' || opts.includes(cur);
  const [sel, setSel] = useState(known ? (cur === '' && f[6] ? opts[0] : cur) : CUSTOM);
  const [txt, setTxt] = useState(known ? '' : cur);
  return (
    <>
      <select name={`f${i}`} value={sel} data-cx={f[6] ? '1' : undefined} disabled={!!f[5]} onChange={(e) => setSel(e.target.value)}>
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
        {f[6] && <option value={CUSTOM}>Other (custom)...</option>}
      </select>
      {f[6] && sel === CUSTOM && (
        <input data-cxin="1" value={txt} onChange={(e) => setTxt(e.target.value)} required placeholder={`Type a custom ${String(f[0]).replace(/\s*\(.*\)/, '').replace(/\s*\*$/, '').toLowerCase()}`} style={{ marginTop: 6 }} />
      )}
    </>
  );
}

export function DrawerField({ f, i }) {
  const t = f[2] || 'text';
  const req = !!f[4];
  return (
    <label>
      {f[0]}{req ? ' *' : ''}
      {t === 'select' ? (
        <SelectField f={f} i={i} />
      ) : t === 'textarea' ? (
        <textarea name={`f${i}`} rows={3} defaultValue={f[1]} required={req} placeholder={f[7] || undefined} />
      ) : t === 'file' ? (
        <input type="file" name={`f${i}`} />
      ) : (
        <input name={`f${i}`} type={t === 'number' || t === 'date' ? t : 'text'} min={t === 'number' ? 0 : undefined}
          defaultValue={f[1]} disabled={!!f[5]} required={req} placeholder={f[7] || undefined} />
      )}
    </label>
  );
}

const MIN_W = 340;
const W_KEY = 'ilm_wm_drawer_w';
const clampW = (w) => Math.round(Math.max(Math.min(MIN_W, innerWidth), Math.min(innerWidth * 0.96, w)));

export default function Drawer() {
  const { drawer, closeDrawer } = useDataStore();
  const [max, setMax] = useState(false);
  const [width, setWidth] = useState(null);
  const [dragging, setDragging] = useState(false);
  const formRef = useRef(null);
  const drag = useRef(null);

  // saved width (per browser) + keep it inside the screen when the window changes
  useEffect(() => {
    try { const w = Number(localStorage.getItem(W_KEY)); if (w) setWidth(clampW(w)); } catch {}
    const onWin = () => setWidth((w) => (w ? clampW(w) : w));
    window.addEventListener('resize', onWin);
    return () => window.removeEventListener('resize', onWin);
  }, []);

  useEffect(() => {
    if (!drawer) return;
    const last = document.activeElement;
    const esc = (e) => e.key === 'Escape' && closeDrawer();
    document.addEventListener('keydown', esc);
    const f = formRef.current?.querySelector('input:not([disabled]),select,textarea');
    if (f) f.focus();
    return () => {
      document.removeEventListener('keydown', esc);
      last && last.focus && last.focus();
    };
  }, [drawer?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (w) => { try { localStorage.setItem(W_KEY, String(w)); } catch {} };
  // Pointer capture: drag keeps working over iframes/inputs, with mouse, pen and touch
  const startDrag = (e) => {
    if (e.button != null && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    // delta based, so it works from the edge handle AND from the header button
    drag.current = { x: e.clientX, w: e.currentTarget.closest('.wmx-dr').getBoundingClientRect().width };
    setDragging(true);
    document.body.classList.add('wmx-resizing');
  };
  const moveDrag = (e) => {
    if (!drag.current) return;
    setMax(false);
    setWidth(clampW(drag.current.w + (drag.current.x - e.clientX)));
  };
  const endDrag = (e) => {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    document.body.classList.remove('wmx-resizing');
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    setWidth((w) => { if (w) save(w); return w; });
  };
  useEffect(() => () => document.body.classList.remove('wmx-resizing'), []);
  const keyResize = (e) => {
    const step = e.shiftKey ? 80 : 24;
    const cur = (e.currentTarget.closest('.wmx-dr')?.getBoundingClientRect().width) || 460;
    let w = null;
    if (e.key === 'ArrowLeft') w = cur + step;
    else if (e.key === 'ArrowRight') w = cur - step;
    else if (e.key === 'Home') w = MIN_W;
    else if (e.key === 'End') w = innerWidth * 0.96;
    if (w == null) return;
    e.preventDefault();
    setMax(false);
    const c = clampW(w);
    setWidth(c); save(c);
  };
  const resetWidth = () => { setMax(false); setWidth(null); try { localStorage.removeItem(W_KEY); } catch {} };
  const grip = { onPointerDown: startDrag, onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag, onDoubleClick: resetWidth, onKeyDown: keyResize };

  const [err, setErr] = useState('');
  useEffect(() => { setErr(''); }, [drawer?.id]);
  const submit = (e) => {
    e.preventDefault();
    if (!drawer.onSubmit) return;
    const v = [...formRef.current.querySelectorAll('[name]')].map((x) => {
      if (x.type === 'file') return x.files[0] ? x.files[0].name : '';
      if (x.dataset.cx && x.value === CUSTOM) return (x.closest('label')?.querySelector('[data-cxin]')?.value || '').trim();
      return x.value;
    });
    const msg = drawer.validate ? drawer.validate(v) : '';
    if (msg) { setErr(msg); return; }
    const fn = drawer.onSubmit;
    closeDrawer();
    fn(v);
  };

  const open = !!drawer;
  return (
    <>
      <div className={'wmx-bd' + (open ? ' open' : '')} onClick={closeDrawer} />
      <div
        className={'wmx-dr' + (open ? ' open' : '') + (max ? ' max' : '') + (dragging ? ' rs' : '')}
        style={!max && width ? { width } : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby="wmx-dt"
      >
        <div className={'wmx-drz' + (dragging ? ' on' : '')} role="separator" aria-orientation="vertical" aria-label="Drag to resize panel (arrow keys also work)" tabIndex={open ? 0 : -1} title="Drag to resize (double-click to reset)" {...grip} />
        <header>
          <h2 id="wmx-dt">{drawer?.title}</h2>
          <button type="button" className="ib rz-btn" aria-label="Drag to resize" title="Drag to resize (double-click to reset)" {...grip}>&#x2194;</button>
          <button type="button" className="ib mx-btn" aria-label={max ? 'Restore panel size' : 'Expand panel'} title={max ? 'Restore' : 'Expand'} onClick={() => setMax((m) => !m)}>{max ? '\u2922' : '\u26F6'}</button>
          <button type="button" className="ib" aria-label="Close" onClick={closeDrawer}>&#x2715;</button>
        </header>
        {drawer && (
          <form key={drawer.id} ref={formRef} className="wmx-df" onSubmit={submit}>
            <div className="wmx-db">
              {drawer.intro && <p className="sub" style={{ margin: '0 0 14px' }}>{drawer.intro}</p>}
              <div className="dform">
                {drawer.fields.map((f, i) => <DrawerField key={i} f={f} i={i} />)}
              </div>
              {err && <div className="wm-err" role="alert">{err}</div>}
            </div>
            <footer>
              <button type="button" className="gh" onClick={closeDrawer}>{drawer.onSubmit ? 'Cancel' : 'Close'}</button>
              {drawer.onSubmit && <button className="btn">{drawer.btn || 'Save'}</button>}
            </footer>
          </form>
        )}
      </div>
    </>
  );
}
