'use client';
import Link from 'next/link';
import { useWmActions, BADGE } from '../context/wmActions';
import { BASE_PATH } from '../data/nav';
import Collapse from './Collapse';
import { StudentsTable, workshopHref } from './wmTables';

const stat = (label, value) => (<div className="st" key={label}><div><b>{value}</b><span>{label}</span></div></div>);

/** One cohort: details and the students enrolled in it. */
export default function CohortDetail({ id }) {
  const A = useWmActions();
  const c = A.byCohort[id];
  const back = <Link className="wm-btn sm" href={`${BASE_PATH}/workshops-cohorts`}>&larr; Workshops &amp; Cohorts</Link>;
  if (!c) return (
    <div className="wm-card"><h2 className="wm-h2">Cohort not found</h2><p className="wm-help">It may have been deleted.</p>{back}</div>
  );
  const w = A.bySlug[c.workshop];
  const st = A.studentsOf(c.id);
  const filled = st.length;
  const paid = st.filter((s) => s.payment === 'Paid').length;
  const avg = filled ? Math.round(st.reduce((n, s) => n + Number(s.attendance || 0), 0) / filled) : 0;
  const on = c.status !== 'Inactive';
  return (
    <div className="wc">
      <div className="wm-row" style={{ margin: '4px 0 10px' }}>
        {back}{w && <Link className="wm-btn sm" href={workshopHref(w.slug)}>{w.title}</Link>}
      </div>
      <div className="wm-ed-h">
        <div>
          <h2 style={{ fontSize: '1.25rem' }}>{c.name} <span className={`b b-${BADGE[c.status]}`}>{c.status}</span></h2>
          <p className="wm-help">{w ? w.title : 'Workshop removed'} · Trainer: {c.trainer || 'Not assigned'} · {c.mode}{c.startDate ? ` · ${c.startDate}` : ''}{c.endDate ? ` to ${c.endDate}` : ''}</p>
        </div>
        <div className="wm-row">
          <button type="button" className="wm-btn" onClick={() => A.editCohort(c)}>Edit</button>
          <button type="button" className="wm-btn" onClick={() => A.cohortsActive([c], !on)}>{on ? 'Deactivate' : 'Activate'}</button>
          <button type="button" className="wm-btn danger" onClick={() => A.delCohorts([c], () => { window.location.href = `${BASE_PATH}/workshops-cohorts`; })}>Delete</button>
        </div>
      </div>
      <div className="stats">
        {stat('Seats filled', `${filled}/${c.seats}`)}{stat('Seats free', Math.max(0, c.seats - filled))}
        {stat('Paid', paid)}{stat('Payment pending', filled - paid)}{stat('Average attendance', `${avg}%`)}
      </div>
      <Collapse id="cd-students" title="Students" badge={filled}
        sub="Add, edit, transfer, block or delete. Seats filled updates by itself."
        actions={<button type="button" className="wm-btn primary" onClick={() => A.addStudent(c.id)}>+ Add student</button>}>
        <StudentsTable A={A} rows={st} hideCohort empty="No students in this cohort yet. Click + Add student." />
      </Collapse>
    </div>
  );
}
