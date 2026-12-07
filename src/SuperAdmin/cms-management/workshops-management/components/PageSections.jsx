'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useCms } from '../context/CmsContext';
import { sectionById } from '../data/cmsSchema';
import { BASE_PATH } from '../data/nav';
import { Field } from './Fields';
import PagesManager from './PagesManager';
import Collapse from './Collapse';

export default function PageSections() {
  const cms = useCms();
  const { draft, sel, setSel, changed } = cms;
  const [q, setQ] = useState('');
  const s = sectionById(sel);
  const sd = draft.sections[sel];
  const L = draft.order.filter((id) => !q || sectionById(id).name.toLowerCase().includes(q.toLowerCase()));
  let last = '';

  return (
    <div>
      <PagesManager />
      {/* Section picker (no third sidebar, so only 2 sidebars exist) */}
      <div className="ps-split">
      <Collapse id="sections" title="Sections" badge={draft.order.length} sub="Order and visibility on the public page">
        <input className="wm-in" placeholder="Search sections" aria-label="Search sections" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="ps-scroll">
        <ul className="wm-sl sec-grid">
          {L.map((id) => {
            const x = sectionById(id), on = draft.sections[id].enabled, ix = draft.order.indexOf(id);
            const head = x.group !== last ? (
              <li key={'g' + id} className="wm-gh" style={{ background: 'none', padding: 0, border: 0 }}>{x.group.toUpperCase()}</li>
            ) : null;
            last = x.group;
            return [
              head,
              <li key={id} className={(sel === id ? 'on' : '') + (on ? '' : ' off')}>
                <button type="button" className="wm-sn" onClick={() => setSel(id)}>
                  {x.name}{changed(id) && <i className="wm-dot" title="Unpublished changes" />}
                </button>
                <span className="wm-row">
                  <button type="button" className="wm-ic" aria-label="Move up" disabled={ix === 0} onClick={() => cms.moveSection(id, -1)}>^</button>
                  <button type="button" className="wm-ic" aria-label="Move down" disabled={ix === draft.order.length - 1} onClick={() => cms.moveSection(id, 1)}>v</button>
                  <label className="wm-sw" title={on ? 'Visible' : 'Hidden'}>
                    <input type="checkbox" checked={on} aria-label={`Show ${x.name}`} onChange={(e) => cms.toggleSection(id, e.target.checked)} /><i />
                  </label>
                </span>
              </li>,
            ];
          })}
          {!L.length && <li className="wm-empty">No sections match.</li>}
        </ul>
        </div>
      </Collapse>

      <Collapse id="editor" htmlId="wm-editor" title={s.name} sub={s.desc}
        actions={
          <>
            <label className="wm-sw">
              <input type="checkbox" checked={sd.enabled} onChange={(e) => cms.toggleSection(sel, e.target.checked)} /><i />
              <span>{sd.enabled ? 'Visible' : 'Hidden'}</span>
            </label>
            <button type="button" className="wm-btn sm"
              onClick={() => cms.confirm(`Reset "${s.name}" to default?`, 'Your edits in this section will be replaced by the original sample content.', 'Reset', () => cms.resetSection(sel))}>
              Reset to default
            </button>
          </>
        }>
        {!sd.enabled && <div className="wm-note">This section is hidden. Content is kept but will not appear on the public page.</div>}
        {sel === 'workshops' && (
          <div className="wm-note">
            Workshop records live in the <b>Workshops &amp; Cohorts</b> page. Only references are stored here.{' '}
            <Link className="wm-btn sm" href={`${BASE_PATH}/workshops-cohorts`}>Open Workshops &amp; Cohorts</Link>
          </div>
        )}
        <p className="wm-help">Empty fields fall back to the public page&apos;s built-in default.</p>
        <div className="wm-fields">
          {s.fields.map((f) => <Field key={sel + f.key} f={f} path={`sections/${sel}/data/${f.key}`} />)}
        </div>
      </Collapse>
      </div>
    </div>
  );
}
