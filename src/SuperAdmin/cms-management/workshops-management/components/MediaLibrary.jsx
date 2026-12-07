'use client';
import { useState } from 'react';
import { useCms, MR } from '../context/CmsContext';

/** `pick` = { kind, path } used when media is chosen from the Library dialog */
export default function MediaLibrary({ pick }) {
  const cms = useCms();
  const [mq, setMq] = useState('');
  const [mk, setMk] = useState('all');
  const [alt, setAlt] = useState('');
  const k = pick ? pick.kind : mk;
  const L = cms.media.filter(
    (m) => (k === 'all' || m.kind === k) && (!mq || `${m.name} ${m.alt}`.toLowerCase().includes(mq.toLowerCase()))
  );
  const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

  return (
    <>
      <div className="wm-toolbar">
        <input className="wm-in" placeholder="Search by name or alt text" value={mq} onChange={(e) => setMq(e.target.value)} />
        {pick ? <span /> : (
          <select className="wm-in" value={mk} onChange={(e) => setMk(e.target.value)}>
            <option value="all">All</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
          </select>
        )}
        <input className="wm-in" placeholder="Alt text for next upload" value={alt} onChange={(e) => setAlt(e.target.value)} />
        <label className="wm-btn primary" style={{ margin: 0 }}>
          Upload
          <input type="file" hidden multiple accept={[...MR.image.t, ...MR.video.t].join(',')}
            onChange={(e) => { cms.upload(e.target.files, alt, () => setAlt('')); e.target.value = ''; }} />
        </label>
      </div>
      <small className="wm-help">Images: {MR.image.l}. Videos: {MR.video.l}. Demo mode: files under 1.5 MB (browser storage).</small>
      {!L.length && <div className="wm-empty">No media yet. Empty fields use the existing ILM ORA assets automatically.</div>}
      <div className="wm-grid">
        {L.map((m) => (
          <figure key={m.id} className="wm-tile">
            <button type="button" className="wm-thumb" aria-label={m.name} onClick={pick ? () => cms.pickMedia(m.id) : undefined}>
              {m.kind === 'video' ? <video src={m.url} muted preload="metadata" /> : <img src={m.url} alt={m.alt} loading="lazy" />}
            </button>
            <figcaption>
              <b title={m.name}>{m.name}</b>
              <small>{m.kind} &bull; {size(m.size)}</small>
              {!pick && (
                <>
                  <input className="wm-in" defaultValue={m.alt} placeholder="Alt text"
                    onBlur={(e) => e.target.value !== m.alt && cms.setAlt(m.id, e.target.value)} />
                  <div className="wm-row">
                    <button type="button" className="wm-btn sm" onClick={() => navigator.clipboard && navigator.clipboard.writeText(m.url)}>Copy URL</button>
                    <button type="button" className="wm-btn sm danger" onClick={() => cms.deleteMedia(m.id)}>Delete</button>
                  </div>
                </>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
