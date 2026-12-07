'use client';
import Link from 'next/link';
import { WORKSHOP_STATUS, COHORT_STATUS, STUDENT_STATUS } from '../context/DataStore';
import { BADGE, money } from '../context/wmActions';
import { BASE_PATH } from '../data/nav';
import Grid from './Grid';

export const workshopHref = (slug) => `${BASE_PATH}/workshops-cohorts/w/${slug}`;
export const cohortHref = (id) => `${BASE_PATH}/workshops-cohorts/c/${id}`;
const badge = (s) => <span className={`b b-${BADGE[s] || 'n'}`}>{s}</span>;
const exported = (A) => (n, sel) => A.toast(`${n} row(s) exported${sel ? ' (selected)' : ''}.`);

export function WorkshopsTable({ A, rows = A.workshops }) {
  return (
    <Grid noun="workshop" rows={rows} statuses={WORKSHOP_STATUS} onExported={exported(A)}
      cols={[
        { h: 'Workshop', cell: (w) => (<><Link className="pm-name pm-link" href={workshopHref(w.slug)}>{w.title}</Link><span className="pm-slug">/{w.slug}</span></>) },
        { h: 'Category', cell: (w) => (<>{w.category}<span className="pm-slug" style={{ display: 'block' }}>{w.level} · {w.mode}</span></>) },
        { h: 'Price', cell: (w) => money(w.price) },
        { h: 'Cohorts', cell: (w) => A.cohortsOf(w.slug).length },
        { h: 'Status', cell: (w) => badge(w.status) },
      ]}
      searchText={(w) => `${w.title} ${w.slug} ${w.category} ${w.trainer}`}
      isActive={(w) => w.status !== 'Inactive' && w.status !== 'Draft'}
      onToggle={(w) => A.workshopsActive([w], w.status === 'Inactive' || w.status === 'Draft')}
      onEdit={A.editWorkshop} onDelete={(w) => A.delWorkshops([w])}
      bulk={{ activate: (l) => A.workshopsActive(l, true), deactivate: (l) => A.workshopsActive(l, false), del: A.delWorkshops }}
      csv={{ name: 'workshops', head: ['Title', 'Slug', 'Category', 'Level', 'Mode', 'Price (Rs)', 'Seats per cohort', 'Duration', 'Start date', 'Trainer', 'Cohorts', 'Status'],
        row: (w) => [w.title, w.slug, w.category, w.level, w.mode, w.price, w.seats, w.duration, w.startDate, w.trainer, A.cohortsOf(w.slug).length, w.status] }}
      empty="No workshops yet. Click + Add workshop." />
  );
}

export function CohortsTable({ A, rows = A.cohorts, hideWorkshop = false, empty = 'No cohorts yet. Click + Add cohort.' }) {
  return (
    <Grid noun="cohort" rows={rows} statuses={COHORT_STATUS} onExported={exported(A)}
      cols={[
        { h: 'Cohort', cell: (c) => (<><Link className="pm-name pm-link" href={cohortHref(c.id)}>{c.name}</Link><span className="pm-slug">{c.mode}{c.startDate ? ` · starts ${c.startDate}` : ''}</span></>) },
        ...(hideWorkshop ? [] : [{ h: 'Workshop', cell: (c) => A.bySlug[c.workshop] ? <Link className="pm-link" href={workshopHref(c.workshop)}>{A.bySlug[c.workshop].title}</Link> : <span className="wm-help">Workshop removed</span> }]),
        { h: 'Trainer', cell: (c) => c.trainer || '-' },
        { h: 'Seats', cell: (c) => `${A.filledOf(c.id)}/${c.seats}` },
        { h: 'Status', cell: (c) => badge(c.status) },
      ]}
      searchText={(c) => `${c.name} ${A.bySlug[c.workshop]?.title || ''} ${c.trainer}`}
      isActive={(c) => c.status !== 'Inactive'}
      onToggle={(c) => A.cohortsActive([c], c.status === 'Inactive')}
      onEdit={A.editCohort} onDelete={(c) => A.delCohorts([c])}
      bulk={{ activate: (l) => A.cohortsActive(l, true), deactivate: (l) => A.cohortsActive(l, false), del: A.delCohorts }}
      csv={{ name: 'cohorts', head: ['Cohort', 'Workshop', 'Trainer', 'Seats filled', 'Total seats', 'Start date', 'End date', 'Mode', 'Status'],
        row: (c) => [c.name, A.bySlug[c.workshop]?.title || '', c.trainer, A.filledOf(c.id), c.seats, c.startDate, c.endDate, c.mode, c.status] }}
      empty={empty} />
  );
}

export function StudentsTable({ A, rows = A.students, hideCohort = false, empty = 'No students yet. Click + Add student.' }) {
  return (
    <Grid noun="student" rows={rows} statuses={STUDENT_STATUS} onExported={exported(A)} activeLabel="Active" inactiveLabel="Blocked"
      cols={[
        { h: 'Student', cell: (s) => (<><span className="pm-name">{s.name}</span><span className="pm-slug">{s.email || '-'}</span></>) },
        ...(hideCohort ? [] : [{ h: 'Cohort', cell: (s) => A.byCohort[s.cohort] ? <Link className="pm-link" href={cohortHref(s.cohort)}>{A.byCohort[s.cohort].name}</Link> : '-' }]),
        { h: 'Payment', cell: (s) => badge(s.payment) },
        { h: 'Attendance', cell: (s) => `${s.attendance}%` },
        { h: 'Status', cell: (s) => badge(s.status) },
      ]}
      searchText={(s) => `${s.name} ${s.email} ${s.phone} ${A.byCohort[s.cohort]?.name || ''}`}
      isActive={(s) => s.status !== 'Blocked'}
      onToggle={(s) => A.studentsActive([s], s.status === 'Blocked')}
      onEdit={A.editStudent} onDelete={(s) => A.delStudents([s])}
      extra={(s) => <button type="button" className="wm-btn sm" onClick={() => A.transferStudent(s)}>Transfer</button>}
      bulk={{ activate: (l) => A.studentsActive(l, true), deactivate: (l) => A.studentsActive(l, false), del: A.delStudents }}
      csv={{ name: 'students', head: ['Name', 'Email', 'Phone', 'Cohort', 'Workshop', 'Payment', 'Attendance (%)', 'Status'],
        row: (s) => [s.name, s.email, s.phone, A.byCohort[s.cohort]?.name || '', A.bySlug[A.byCohort[s.cohort]?.workshop]?.title || '', s.payment, s.attendance, s.status] }}
      empty={empty} />
  );
}
