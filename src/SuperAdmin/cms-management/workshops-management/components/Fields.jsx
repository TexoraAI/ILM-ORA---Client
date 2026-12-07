'use client';
import { useState } from 'react';
import { useCms, MR } from '../context/CmsContext';

const WIDE = ['textarea', 'list', 'image', 'video', 'tags', 'programs'];

export function Field({ f, path }) {
  const cms = useCms();
  const v = cms.getP(path);
  return (
    <div className={'wm-field' + (WIDE.includes(f.type) ? ' wide' : '')}>
      <span className="wm-label">{f.label}</span>
      <Control f={f} v={v} path={path} />
      {f.help && <small className="wm-help">{f.help}</small>}
    </div>
  );
}

function Control({ f, v, path }) {
  const { setP, programs } = useCms();
  switch (f.type) {
    case 'textarea':
      return <textarea className="wm-in" rows={3} value={v || ''} onChange={(e) => setP(path, e.target.value)} />;
    case 'number':
      return (
        <input className="wm-in" type="number" min={f.min} max={f.max} value={v ?? ''}
          onChange={(e) => setP(path, e.target.value === '' ? '' : Number(e.target.value))} />
      );
    case 'datetime':
      return <input className="wm-in" type="datetime-local" value={v || ''} onChange={(e) => setP(path, e.target.value)} />;
    case 'toggle':
      return (
        <label className="wm-sw">
          <input type="checkbox" checked={!!v} onChange={(e) => setP(path, e.target.checked)} /><i />
        </label>
      );
    case 'select':
      return (
        <select className="wm-in" value={v || ''} onChange={(e) => setP(path, e.target.value)}>
          <option value="">Default</option>
          {f.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      );
    case 'image':
    case 'video':
      return <MediaControl f={f} v={v} path={path} />;
    case 'tags':
      return <TagControl v={v} path={path} />;
    case 'program':
      return (
        <select className="wm-in" value={v || ''} onChange={(e) => setP(path, e.target.value)}>
          <option value="">None (catalog page)</option>
          {v && !programs.some((x) => x.slug === v) && <option value={v}>{v} (not found)</option>}
          {programs.map((x) => <option key={x.slug} value={x.slug}>{x.title}</option>)}
        </select>
      );
    case 'programs':
      return <ProgramsControl v={v} path={path} />;
    case 'list':
      return <ListControl f={f} v={v} path={path} />;
    default:
      return (
        <input className="wm-in" type={f.type === 'url' ? 'url' : 'text'} value={v || ''}
          placeholder={f.placeholder || undefined} onChange={(e) => setP(path, e.target.value)} />
      );
  }
}

function MediaControl({ f, v, path }) {
  const { setP, upload, openPicker } = useCms();
  const k = f.type === 'video' ? 'video' : 'image';
  const [broken, setBroken] = useState(false);
  return (
    <div className="wm-media">
      <div className="wm-prev">
        {v && !broken ? (
          k === 'video' ? <video src={v} muted preload="metadata" /> : <img src={v} alt="" onError={() => setBroken(true)} />
        ) : v ? 'Media not found' : 'Using built-in default'}
      </div>
      <div className="wm-ctl">
        <input className="wm-in" aria-label={f.label} value={v || ''}
          placeholder={k === 'video' ? 'https://.../video.mp4' : 'https://.../image.webp (empty = default)'}
          onChange={(e) => { setBroken(false); setP(path, e.target.value); }} />
        <div className="wm-row">
          <label className="wm-btn sm" style={{ margin: 0 }}>
            Upload
            <input type="file" hidden accept={MR[k].t.join(',')}
              onChange={(e) => { upload(e.target.files, '', (m) => { setBroken(false); setP(path, m.url); }); e.target.value = ''; }} />
          </label>
          <button type="button" className="wm-btn sm" onClick={() => openPicker(k, path)}>Library</button>
          {v && <button type="button" className="wm-btn sm" onClick={() => setP(path, '')}>Use default</button>}
        </div>
        <small className="wm-help">{MR[k].l}</small>
      </div>
    </div>
  );
}

function TagControl({ v, path }) {
  const { removeValue, addValue } = useCms();
  const [txt, setTxt] = useState('');
  return (
    <>
      <div className="wm-chips">
        {(v || []).map((t) => (
          <span key={t} className="wm-chip">{t}
            <button type="button" aria-label="Remove" onClick={() => removeValue(path, t)}>x</button>
          </span>
        ))}
      </div>
      <input className="wm-in" placeholder="Type and press Enter" value={txt}
        onChange={(e) => setTxt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const t = txt.trim();
          if (t) addValue(path, t);
          setTxt('');
        }} />
    </>
  );
}

function ProgramsControl({ v, path }) {
  const { programs, removeValue, addValue } = useCms();
  const a = Array.isArray(v) ? v : [];
  return (
    <>
      <div className="wm-chips">
        {a.map((s) => {
          const x = programs.find((y) => y.slug === s);
          return (
            <span key={s} className={'wm-chip' + (x ? '' : ' warn')}>{x ? x.title : `${s} (missing)`}
              <button type="button" aria-label="Remove" onClick={() => removeValue(path, s)}>x</button>
            </span>
          );
        })}
      </div>
      <select className="wm-in" value="" onChange={(e) => e.target.value && addValue(path, e.target.value)}>
        <option value="">Add a workshop</option>
        {programs.filter((x) => !a.includes(x.slug)).map((x) => <option key={x.slug} value={x.slug}>{x.title}</option>)}
      </select>
    </>
  );
}

function ListControl({ f, v, path }) {
  const cms = useCms();
  const it = Array.isArray(v) ? v : [];
  const [open, setOpen] = useState(-1);
  const noun = f.label.replace(/ \(.*\)/, '').replace(/s$/, '');
  const lab = (x, i) =>
    (f.itemLabel && x && typeof x[f.itemLabel] === 'string' && x[f.itemLabel].trim()) || `${noun} ${i + 1}`;
  const IcBtn = ({ t, label, onClick, disabled, danger }) => (
    <button type="button" className={'wm-ic' + (danger ? ' danger' : '')} title={label} aria-label={label} disabled={disabled} onClick={onClick}>{t}</button>
  );
  return (
    <div className="wm-list">
      {!it.length && <div className="wm-empty">No items yet.</div>}
      {it.map((x, i) => (
        <div key={i} className={'wm-item' + (open === i ? ' open' : '')}>
          <div className="wm-item-h">
            <button type="button" className="wm-item-t" onClick={() => setOpen(open === i ? -1 : i)}>
              {i + 1}. {lab(x, i)}
            </button>
            {x.visible === false && <span className="wm-tag">Hidden</span>}
            {x.active === false && <span className="wm-tag">Inactive</span>}
            {x.verified === false && <span className="wm-tag amber">Sample</span>}
            <span className="wm-row">
              <IcBtn t="^" label="Move up" disabled={i === 0} onClick={() => { cms.moveItem(path, i, -1); setOpen(i - 1); }} />
              <IcBtn t="v" label="Move down" disabled={i === it.length - 1} onClick={() => { cms.moveItem(path, i, 1); setOpen(i + 1); }} />
              <IcBtn t="+1" label="Duplicate" onClick={() => { cms.dupItem(path, i); setOpen(i + 1); }} />
              <IcBtn t="x" label="Delete" danger onClick={() =>
                cms.confirm('Delete this item?',
                  `"${Object.values(x).find((s) => typeof s === 'string' && s.trim()) || 'Item ' + (i + 1)}" will be removed from the draft.`,
                  'Delete', () => { cms.removeItem(path, i); setOpen(-1); })} />
            </span>
          </div>
          {open === i && (
            <div className="wm-item-b">
              {f.fields.map((g) => <Field key={g.key} f={g} path={`${path}/${i}/${g.key}`} />)}
            </div>
          )}
        </div>
      ))}
      <button type="button" className="wm-btn sm" onClick={() => { cms.addItem(path); setOpen(it.length); }}>
        + Add {noun.toLowerCase()}
      </button>
    </div>
  );
}
