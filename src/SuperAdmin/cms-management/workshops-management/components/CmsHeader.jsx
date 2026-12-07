'use client';
import { useEffect, useState } from 'react';
import { useCms, tsFmt } from '../context/CmsContext';

/** Above the CMS pages: title, Save / Publish bar, stats */
export default function CmsHeader({ title = 'Workshops Management', sub }) {
  const cms = useCms();
  const [stats, setStats] = useState(false);
  useEffect(() => { try { if (localStorage.getItem('ilm_wm_stats') === '1') setStats(true); } catch {} }, []);
  const flipStats = () => setStats((v) => { try { localStorage.setItem('ilm_wm_stats', v ? '0' : '1'); } catch {} return !v; });
  const { draft: c, dirty, unpublished: n, programs, meta } = cms;
  const cnt = (id, k, f) => c.sections[id].data[k].filter(f || (() => 1)).length;
  const st = [
    ['Sections', c.order.length],
    ['Active', c.order.filter((i) => c.sections[i].enabled).length],
    ['Hidden', c.order.filter((i) => !c.sections[i].enabled).length],
    ['Draft changes', n],
    ['Workshops', programs.length],
    ['Mentors', cnt('mentors', 'items', (m) => m.active !== false)],
    ['Testimonials', cnt('wallOfLove', 'items', (m) => m.visible !== false)],
  ];
  return (
    <>
      <div className="wm-head">
        <div>
          <h1>{title} <span className="wm-badge amber">Demo mode: sample data</span></h1>
          <p className="sub" style={{ marginBottom: 0 }}>
            {sub || 'Full control of the public Workshops page: sections, workshops & cohorts, media. Changes stay private until you publish.'}
          </p>
        </div>
        <div className="wm-row">
          <span className={'wm-badge ' + (dirty ? 'amber' : 'green')}>
            {dirty ? 'Unsaved changes' : n ? `${n} unpublished` : 'Up to date'}
          </span>
          <button type="button" className="wm-btn" onClick={flipStats} aria-expanded={stats} title="Show or hide the stats cards">{stats ? 'Hide stats' : 'Show stats'}</button>
          <button type="button" className="wm-btn" onClick={cms.openPreview}>Preview</button>
          <button type="button" className="wm-btn" disabled={!dirty} onClick={() => cms.saveDraft()}>Save draft</button>
          <button type="button" className="wm-btn primary" onClick={cms.openPublish}>Publish</button>
        </div>
      </div>
      {stats && <div className="stats">
        {st.map((x) => (
          <div key={x[0]} className="st"><div><b>{x[1]}</b><span>{x[0]}</span></div></div>
        ))}
        <div className="st">
          <div>
            <span>Last updated</span><b style={{ fontSize: '.78rem' }}>{tsFmt(meta.lastUpdated)}</b>
            <span>Last published</span><b style={{ fontSize: '.78rem' }}>{tsFmt(meta.lastPublished)}</b>
          </div>
        </div>
      </div>}
    </>
  );
}
