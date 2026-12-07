'use client';
import { useEffect, useState } from 'react';
import Icon from './Icon';

/**
 * Collapsible card. Open/closed state is remembered per browser (localStorage `ilm_wm_open_<id>`).
 * `actions` stay visible when collapsed. Any code can open one with:
 *   window.dispatchEvent(new CustomEvent('wm-open', { detail: '<id>' }))
 */
export default function Collapse({ id, title, sub, badge, actions, defaultOpen = true, htmlId, className = '', children }) {
  const [open, setOpen] = useState(defaultOpen);
  useEffect(() => {
    try { const v = localStorage.getItem('ilm_wm_open_' + id); if (v === '0' || v === '1') setOpen(v === '1'); } catch {}
    const h = (e) => e.detail === id && setOpen(true);
    window.addEventListener('wm-open', h);
    return () => window.removeEventListener('wm-open', h);
  }, [id]);
  const flip = () => setOpen((o) => { try { localStorage.setItem('ilm_wm_open_' + id, o ? '0' : '1'); } catch {} return !o; });
  return (
    <section className={'wm-card cl' + (open ? ' is-open' : '') + (className ? ' ' + className : '')} id={htmlId}>
      <div className="cl-h">
        <button type="button" className="cl-t" onClick={flip} aria-expanded={open} aria-controls={'cl-' + id}>
          <span className="cl-chev"><Icon name="chev" size={16} /></span>
          <span className="cl-tt">
            <b>{title}{badge != null && <span className="wm-badge">{badge}</span>}</b>
            {sub && <small>{sub}</small>}
          </span>
        </button>
        {actions && <div className="wm-row cl-act">{actions}</div>}
      </div>
      {open && <div className="cl-b" id={'cl-' + id}>{children}</div>}
    </section>
  );
}
