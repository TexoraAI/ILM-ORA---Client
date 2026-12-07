'use client';
import { useEffect, useRef, useState } from 'react';
import './workshops-management.css';
import { DataStoreProvider, useDataStore } from '../context/DataStore';
import { CmsProvider } from '../context/CmsContext';
import SubSidebar from './SubSidebar';
import Drawer from './Drawer';
import Toast from './Toast';
import CmsModals from './CmsModals';

/**
 * app/superadmin/workshops-management/layout.jsx uses this component.
 * Providers live here, so state (draft, audit log, etc.) is kept while moving between sub-sidebar pages.
 */
/** Is the host app (main layout) in dark mode right now? Uses its class/attributes, else the real background colour behind this module. */
const lum = (c) => {
  const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);
  if (a === 0) return null;
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
};
const hostDark = (node) => {
  const h = document.documentElement, b = document.body;
  const v = (el) => [el.getAttribute('data-theme'), el.getAttribute('data-bs-theme'), el.getAttribute('data-mode')].filter(Boolean).join(' ') + ' ' + el.className;
  const t = (v(h) + ' ' + v(b)).toLowerCase();
  if (/(^|[\s_-])dark(?![a-z])/.test(t)) return true;
  if (/(^|[\s_-])light(?![a-z])/.test(t)) return false;
  for (let el = node && node.parentElement; el; el = el.parentElement) {
    const l = lum(getComputedStyle(el).backgroundColor);
    if (l != null) return l < 0.45;
  }
  return false;
};

export default function WorkshopsManagementShell({ children }) {
  return (
    <DataStoreProvider>
      <CmsProvider>
        <Frame>{children}</Frame>
      </CmsProvider>
    </DataStoreProvider>
  );
}

function Frame({ children }) {
  const { drawer } = useDataStore();
  // on wide screens the form opens inside the page (docked), so the sub-sidebar folds away to make room
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width:1100px)');
    const f = () => setWide(mq.matches); f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  // Theme follows the host app's own light/dark switch (no separate toggle here)
  const root = useRef(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const sync = () => setDark(hostDark(root.current));
    sync();
    const mo = new MutationObserver(sync);
    for (let el = root.current && root.current.parentElement; el; el = el.parentElement)
      mo.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-bs-theme', 'data-mode'] });
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener?.('change', sync);
    const tm = setInterval(sync, 800); // safety net for hosts that switch via CSS variables
    return () => { mo.disconnect(); mq?.removeEventListener?.('change', sync); clearInterval(tm); };
  }, []);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const docked = wide && !!drawer;
  return (
    <div className="wmx" ref={root} data-wm-theme={dark ? 'dark' : 'light'}>
      <div className="wmx-shell">
        <SubSidebar
          collapsed={collapsed || docked}
          mobileOpen={mobileOpen}
          onToggle={() => { if (window.innerWidth > 860) setCollapsed((c) => !c); else setMobileOpen((o) => !o); }}
        />
        <div className="wmx-content" onClick={() => setMobileOpen(false)}>{children}</div>
        <Drawer />
      </div>
      <Toast />
      <CmsModals />
    </div>
  );
}
