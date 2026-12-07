'use client';
import Link from 'next/link';
import { useWmActions, money, BADGE } from '../context/wmActions';
import { BASE_PATH } from '../data/nav';
import Collapse from './Collapse';
import { CohortsTable } from './wmTables';

const stat = (label, value) => (<div className="st" key={label}><div><b>{value}</b><span>{label}</span></div></div>);

/** One workshop: details, quick actions and its cohorts. */
export default function WorkshopDetail({ slug }) {
  const A = useWmActions();
  const w = A.bySlug[slug];
  const back = <Link className="wm-btn sm" href={`${BASE_PATH}/workshops-cohorts`}>&larr; Workshops &amp; Cohorts</Link>;
  if (!w) return (
    <div className="wm-card"><h2 className="wm-h2">Workshop not found</h2><p className="wm-help">It may have been deleted.</p>{back}</div>
  );
  const cs = A.cohortsOf(w.slug);
  const enrolled = cs.reduce((n, c) => n + A.filledOf(c.id), 0);
  const on = w.status === 'Active';
  return (
    <div className="wc">
      <div className="wm-row" style={{ margin: '4px 0 10px' }}>{back}</div>
      <div className="wm-ed-h">
        <div>
          <h2 style={{ fontSize: '1.25rem' }}>{w.title} <span className={`b b-${BADGE[w.status]}`}>{w.status}</span></h2>
          <p className="wm-help">/{w.slug} · {w.category}</p>
        </div>
        <div className="wm-row">
          <button type="button" className="wm-btn" onClick={() => A.editWorkshop(w)}>Edit</button>
          <button type="button" className="wm-btn" onClick={() => A.workshopsActive([w], !on)}>{on ? 'Deactivate' : 'Activate'}</button>
          <button type="button" className="wm-btn danger" onClick={() => A.delWorkshops([w], () => { window.location.href = `${BASE_PATH}/workshops-cohorts`; })}>Delete</button>
        </div>
      </div>
      <div className="stats">
        {stat('Price', money(w.price))}{stat('Level', w.level)}{stat('Mode', w.mode)}{stat('Duration', w.duration || '-')}
        {stat('Seats per cohort', w.seats)}{stat('Cohorts', cs.length)}{stat('Students enrolled', enrolled)}
      </div>
      <Collapse id="wd-info" title="About this workshop" sub="Trainer, start date and description">
        <div className="wm-fields">
          <div className="wm-field"><span className="wm-label">Trainer</span>{w.trainer || 'Not assigned'}</div>
          <div className="wm-field"><span className="wm-label">Start date</span>{w.startDate || '-'}</div>
          <div className="wm-field wide"><span className="wm-label">Description</span>{w.description || <span className="wm-help">No description yet. Use Edit to add one.</span>}</div>
          {w.banner && <div className="wm-field wide"><span className="wm-label">Banner</span><img src={w.banner} alt="" style={{ maxHeight: 160, borderRadius: 8 }} onError={(e) => { e.currentTarget.style.display = 'none'; }} /></div>}
        </div>
      </Collapse>
      <Collapse id="wd-cohorts" title="Cohorts of this workshop" badge={cs.length}
        actions={<button type="button" className="wm-btn primary" onClick={() => A.addCohort(w.slug)}>+ Add cohort</button>}>
        <CohortsTable A={A} rows={cs} hideWorkshop empty="No cohorts for this workshop yet. Click + Add cohort." />
      </Collapse>
    </div>
  );
}
