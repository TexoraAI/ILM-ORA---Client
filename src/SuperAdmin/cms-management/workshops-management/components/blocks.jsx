'use client';
import { useRef } from 'react';
import { DrawerField } from './Drawer';
import Icon from './Icon';

export const Head = ({ t, s, g }) => (
  <div className="bh">
    <div>
      <h2>{t}</h2>
      {s && <p>{s}</p>}
    </div>
    {g && <span className="tag">{g}</span>}
  </div>
);

/** "#g Text" => badge, "!A|B" => action buttons, else text */
export function Cell({ c, onAct }) {
  c = String(c);
  if (c[0] === '#') return <span className={`b b-${c[1]}`}>{c.slice(3)}</span>;
  if (c[0] === '!')
    return c.slice(1).split('|').map((t) => (
      <button key={t} type="button" className="act sm" onClick={() => onAct && onAct(t)}>{t}</button>
    ));
  return c;
}

export function Cols({ b }) {
  const m = Math.max(...b.d.map((x) => x[1]));
  return (
    <>
      <Head t={b.title} s={b.sub} g={b.tag} />
      <div className="cols">
        {b.d.map((x) => (
          <div key={x[0]}><i style={{ height: `${Math.round((x[1] / m) * 100)}%` }} />{x[0]}</div>
        ))}
      </div>
    </>
  );
}

export function Bars({ b }) {
  return (
    <>
      <Head t={b.title} s={b.sub} g={b.tag} />
      {b.d.map((x) => (
        <div key={x[0]} className={`bar ${b.c || ''}`}>
          <span>{x[0]}</span>
          <i><u style={{ width: `${Math.min(100, (x[1] / (b.max || 100)) * 100)}%` }} /></i>
          <span>{x[2] || x[1]}</span>
        </div>
      ))}
    </>
  );
}

function startColResize(e, th) {
  e.preventDefault();
  e.stopPropagation();
  const t = th.closest('table');
  if (!t.dataset.fx) {
    t.querySelectorAll('th').forEach((x) => (x.style.width = x.offsetWidth + 'px'));
    t.style.width = t.offsetWidth + 'px';
    t.style.tableLayout = 'fixed';
    t.dataset.fx = '1';
  }
  const sx = e.clientX, sw = th.offsetWidth, tw = t.offsetWidth;
  const mv = (ev) => {
    const d = Math.max(50 - sw, ev.clientX - sx);
    th.style.width = sw + d + 'px';
    t.style.width = tw + d + 'px';
  };
  const up = () => {
    window.removeEventListener('pointermove', mv);
    window.removeEventListener('pointerup', up);
  };
  window.addEventListener('pointermove', mv);
  window.addEventListener('pointerup', up);
}

export function TableBlock({ b, onRowAct }) {
  return (
    <>
      <Head t={b.title} s={b.sub} g={b.tag} />
      <div className="tw">
        <table>
          <thead>
            <tr>
              {b.head.map((h) => (
                <th key={h}>
                  {h}
                  <span className="rz" title="Drag to resize" onPointerDown={(e) => startColResize(e, e.currentTarget.parentElement)} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, ri) => (
              <tr key={ri}>
                {r.map((c, ci) => (
                  <td key={ci}><Cell c={c} onAct={(label) => onRowAct(ri, label)} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function ListBlock({ b }) {
  return (
    <>
      <Head t={b.title} s={b.sub} g={b.tag} />
      {b.items.map((x, i) => (
        <div key={i} className="li">
          <div className="av">{x[0][0]}</div>
          <div><b>{x[0]}</b><span>{x[1]}</span></div>
          {x[2] ? <Cell c={x[2]} /> : null}
        </div>
      ))}
    </>
  );
}

export function CardsBlock({ b }) {
  return (
    <>
      <Head t={b.title} s={b.sub} g={b.tag} />
      <div className="cards">
        {b.items.map((x, i) => {
          const inner = (
            <>
              <b>{x[0]}</b>
              <p>{x[1]}</p>
              {x[2] ? <Cell c={x[2]} /> : null}
            </>
          );
          return x[3] ? (
            <a key={i} className="cd" href={x[3]}>{inner}</a>
          ) : (
            <div key={i} className="cd">{inner}</div>
          );
        })}
      </div>
    </>
  );
}

export function FormBlock({ b, onOpen, onSave }) {
  const ref = useRef(null);
  if (!b.inl) {
    return (
      <>
        <Head t={b.title} s={b.sub} g={b.tag} />
        <button type="button" className="btn" onClick={onOpen}>{b.btn || 'Open form'}</button>
      </>
    );
  }
  return (
    <>
      <Head t={b.title} s={b.sub} g={b.tag} />
      <div ref={ref}>
        <div className="form">
          {b.fields.map((f, i) => <DrawerField key={i} f={f} i={i} />)}
        </div>
        <div className="fa">
          <button type="button" className="btn" onClick={() => onSave([...ref.current.querySelectorAll('[name]')].map((x) => x.value))}>
            {b.btn || 'Save changes'}
          </button>
        </div>
      </div>
    </>
  );
}
