'use client';
import { useEffect } from 'react';
import { useCms, PUBLIC_URL } from '../context/CmsContext';
import { sectionById } from '../data/cmsSchema';
import MediaLibrary from './MediaLibrary';

function Dialog({ title, children, foot, wide, onClose }) {
  return (
    <div className="wm-ov" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'wm-dlg' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="wm-dlg-h">
          <h3>{title}</h3>
          <button type="button" className="wm-ic" aria-label="Close" onClick={onClose}>x</button>
        </div>
        <div className="wm-dlg-b">{children}</div>
        {foot && <div className="wm-dlg-f">{foot}</div>}
      </div>
    </div>
  );
}

export default function CmsModals() {
  const cms = useCms();
  const m = cms.modal;
  useEffect(() => {
    if (!m) return;
    const h = (e) => e.key === 'Escape' && cms.closeModal();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [m]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;
  const close = cms.closeModal;

  if (m.t === 'confirm')
    return (
      <Dialog title={m.title} onClose={close} foot={
        <>
          <button type="button" className="wm-btn" onClick={close}>Cancel</button>
          <button type="button" className="wm-btn primary" onClick={() => { close(); m.run(); }}>{m.ok}</button>
        </>
      }>
        <p>{m.text}</p>
      </Dialog>
    );

  if (m.t === 'pick')
    return (
      <Dialog title={`Choose ${m.kind}`} wide onClose={close}>
        <MediaLibrary pick={m} />
      </Dialog>
    );

  if (m.t === 'prev') {
    const c = cms.draft;
    return (
      <Dialog title="Preview: saved draft" wide onClose={close}>
        <p className="wm-help">
          Public page: <a href={`${PUBLIC_URL}?cms_preview=draft`} target="_blank" rel="noopener noreferrer">open in new tab</a>
        </p>
        <table>
          <thead><tr><th>#</th><th>Section</th><th>Status</th><th>Unpublished</th></tr></thead>
          <tbody>
            {c.order.map((id, i) => (
              <tr key={id}>
                <td>{i + 1}</td>
                <td>{sectionById(id).name}</td>
                <td><span className={'b ' + (c.sections[id].enabled ? 'b-g' : 'b-n')}>{c.sections[id].enabled ? 'Visible' : 'Hidden'}</span></td>
                <td>{cms.changed(id) ? <span className="b b-y">Changed</span> : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Dialog>
    );
  }

  // publish
  const V = cms.validate();
  const n = cms.unpublished;
  return (
    <Dialog title="Publish changes" onClose={close} foot={
      <>
        <button type="button" className="wm-btn" onClick={close}>Cancel</button>
        <button type="button" className="wm-btn primary" disabled={V.e.length > 0} onClick={cms.publish}>Publish now</button>
      </>
    }>
      <p>
        {n ? `${n} section(s) have changes that are not live yet.` : 'There are no changes compared with the live version.'}{' '}
        Publishing updates the public Workshops page for everyone.
      </p>
      {V.e.length > 0 && (
        <div className="wm-err" role="alert"><b>Fix before publishing:</b><ul>{V.e.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {V.w.length > 0 && (
        <div className="wm-note"><b>Please review:</b><ul>{V.w.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      <span className="wm-label">Version note (optional)</span>
      <input className="wm-in" value={cms.note} onChange={(e) => cms.setNote(e.target.value)} placeholder="e.g. Updated Dec cohort dates" />
    </Dialog>
  );
}
