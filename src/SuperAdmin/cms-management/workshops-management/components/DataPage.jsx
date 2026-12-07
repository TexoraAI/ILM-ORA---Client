'use client';
import { useDataStore } from '../context/DataStore';
import { runRowAction, runAdd, runForm, runInline } from '../context/dataActions';
import Icon from './Icon';
import { Cols, Bars, TableBlock, ListBlock, CardsBlock, FormBlock } from './blocks';

/**
 * Generic page: stats + blocks (charts / tables / lists / cards / forms).
 * `embedded` = the CMS header is already shown above, so only the sub-title and Add button are rendered.
 */
export default function DataPage({ pageKey, embedded = false }) {
  const store = useDataStore();
  const p = store.pages[pageKey];
  if (!p) return null;

  const renderBlock = (b, i) => {
    switch (b.t) {
      case 'cols': return <Cols b={b} />;
      case 'bars': return <Bars b={b} />;
      case 'table': return <TableBlock b={b} onRowAct={(ri, label) => runRowAction(store, pageKey, i, ri, label)} />;
      case 'list': return <ListBlock b={b} />;
      case 'cards': return <CardsBlock b={b} />;
      case 'form': return <FormBlock b={b} onOpen={() => runForm(store, pageKey, i)} onSave={(v) => runInline(store, pageKey, i, v)} />;
      default: return null;
    }
  };

  return (
    <div>
      <div className="head">
        <div>
          {embedded ? null : <h1>{p.title}</h1>}
          <p className="sub">{p.sub}</p>
        </div>
        {p.btn && (
          <button type="button" className="btn" onClick={() => runAdd(store, pageKey)}>+ {p.btn}</button>
        )}
      </div>

      {p.stats && (
        <div className="stats">
          {p.stats.map((s, i) => (
            <div key={i} className="st">
              <div className={`ic c-${s[4]}`}><Icon name={s[0]} size={17} /></div>
              <div>
                <b>{s[1]}</b>
                <span>{s[2]}</span>
                {s[3] ? <em>{s[3]}</em> : null}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid">
        {(p.blocks || []).map((b, i) => (
          <section key={i} className={'blk' + (b.w ? ` w${b.w}` : '')}>
            {renderBlock(b, i)}
          </section>
        ))}
      </div>
      <p className="note">This is sample data. Real data will appear once the backend is connected.</p>
    </div>
  );
}
