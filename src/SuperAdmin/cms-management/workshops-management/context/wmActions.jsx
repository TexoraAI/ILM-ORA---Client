'use client';
import { useMemo } from 'react';
import { useCms } from './CmsContext';
import { useDataStore, WORKSHOP_STATUS, COHORT_STATUS, PAYMENT_STATUS } from './DataStore';

/**
 * Shared logic for Workshops, Cohorts and Students (forms, validation, confirmations, audit + toasts).
 * Used by the list page, the workshop / cohort detail pages and the Enrollments page.
 * Everything is saved in this browser only. Nothing here publishes anything.
 */
export const CATEGORIES = ['Programming', 'Security', 'AI', 'Cloud', 'Data', 'Design', 'Career'];
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const MODES = ['Online', 'Offline', 'Hybrid'];
export const BADGE = { Active: 'g', Draft: 'y', Inactive: 'n', Open: 'b', Running: 'g', Closed: 'n', Blocked: 'r', Paid: 'g', Pending: 'y' };
export const money = (n) => (Number(n) ? `Rs ${Number(n).toLocaleString('en-IN')}` : 'Free');
const NONE = 'Not assigned';

export function useWmActions() {
  const cms = useCms();
  const S = useDataStore();
  const { wm, openDrawer, toast, addAudit } = S;
  const { workshops, cohorts, students } = wm;

  const bySlug = useMemo(() => Object.fromEntries(workshops.map((w) => [w.slug, w])), [workshops]);
  const byCohort = useMemo(() => Object.fromEntries(cohorts.map((c) => [c.id, c])), [cohorts]);
  const trainers = useMemo(
    () => [...new Set(['Shareef', 'Raghib', ...cohorts.map((c) => c.trainer), ...workshops.map((w) => w.trainer)].filter(Boolean))],
    [cohorts, workshops]
  );
  const cohortsOf = (slug) => cohorts.filter((c) => c.workshop === slug);
  const studentsOf = (cohortId) => students.filter((s) => s.cohort === cohortId);
  const filledOf = (cohortId) => studentsOf(cohortId).length;
  const cohortLabel = (c) => `${c.name} (${bySlug[c.workshop]?.title || 'no workshop'})`;

  /* ---------------- workshops ---------------- */
  const wForm = (w) => [
    ['Workshop title', w?.title || '', 'text', '', 1, 0, false, 'e.g. Java Full-Stack'],
    ['Slug (URL name, blank = from title)', w?.slug || '', 'text', '', 0, w ? 1 : 0],
    ['Category', w?.category || CATEGORIES[0], 'select', CATEGORIES, 0, 0, true],
    ['Level', w?.level || LEVELS[0], 'select', LEVELS, 0, 0, true],
    ['Mode', w?.mode || MODES[0], 'select', MODES, 0, 0, true],
    ['Price (Rs, 0 = Free)', w ? String(w.price) : '199', 'number'],
    ['Seats per cohort', w ? String(w.seats) : '40', 'number'],
    ['Duration', w?.duration || '', 'text', '', 0, 0, false, 'e.g. 8 weeks'],
    ['Start date', w?.startDate || '', 'date'],
    ['Trainer', w?.trainer || NONE, 'select', [NONE, ...trainers], 0, 0, true],
    ['Description', w?.description || '', 'textarea', '', 0, 0, false, 'Short summary shown to learners'],
    ['Banner image URL (optional)', w?.banner || '', 'text', '', 0, 0, false, 'https://...'],
    ['Status', w?.status || 'Active', 'select', WORKSHOP_STATUS],
  ];
  const wRec = (v) => ({
    title: v[0].trim(), slug: v[1].trim(), category: v[2], level: v[3], mode: v[4], price: Number(v[5]) || 0, seats: Number(v[6]) || 0,
    duration: v[7].trim(), startDate: v[8], trainer: v[9] === NONE ? '' : v[9], description: v[10].trim(), banner: v[11].trim(), status: v[12],
  });
  const wCheck = (v) => (!v[0].trim() ? 'Workshop title is required.' : Number(v[5]) < 0 || Number(v[6]) < 0 ? 'Price and seats cannot be negative.' : '');
  const addWorkshop = () => openDrawer({
    title: 'Add workshop', intro: 'Saved in this browser only. It is not published anywhere.', btn: 'Add workshop', fields: wForm(), validate: wCheck,
    onSubmit: (v) => { const r = S.addWorkshop(wRec(v)); addAudit('Added workshop', r.title); toast(`"${r.title}" added.`); },
  });
  const editWorkshop = (w) => openDrawer({
    title: `Edit workshop: ${w.title}`, btn: 'Save changes', fields: wForm(w), validate: wCheck,
    onSubmit: (v) => { const { slug, ...rec } = wRec(v); S.updateWorkshop(w.id, rec); addAudit('Edited workshop', rec.title); toast('Workshop updated.'); },
  });
  const delWorkshops = (list, done) => {
    const nc = list.reduce((a, w) => a + cohortsOf(w.slug).length, 0);
    const ns = list.reduce((a, w) => a + cohortsOf(w.slug).reduce((b, c) => b + filledOf(c.id), 0), 0);
    cms.confirm(
      list.length === 1 ? `Delete "${list[0].title}"?` : `Delete ${list.length} workshops?`,
      `This removes ${list.length === 1 ? 'the workshop' : 'these workshops'} from this browser only. This cannot be undone.` +
        (nc ? ` ${nc} linked cohort(s)${ns ? ` and ${ns} student(s)` : ''} will be deleted too.` : ''),
      'Delete',
      () => {
        const g = S.deleteWorkshops(list.map((w) => w.id));
        addAudit(list.length === 1 ? 'Deleted workshop' : `Deleted ${list.length} workshops`, list.length === 1 ? list[0].title : 'Workshops & Cohorts');
        toast(`${list.length} workshop(s) deleted${g.cohorts ? `, ${g.cohorts} cohort(s) removed` : ''}.`);
        done && done();
      }
    );
  };
  const workshopsActive = (list, on) => {
    S.setWorkshopsActive(list.map((w) => w.id), on);
    addAudit(`${on ? 'Activated' : 'Deactivated'} ${list.length} workshops`, 'Workshops & Cohorts');
    toast(`${list.length} workshop(s) ${on ? 'activated' : 'deactivated'}.`);
  };

  /* ---------------- cohorts ---------------- */
  const wTitles = workshops.map((w) => w.title);
  const cForm = (c, presetSlug) => [
    ['Cohort name', c?.name || '', 'text', '', 1, 0, false, 'e.g. Java Batch 3'],
    ['Workshop', (c ? bySlug[c.workshop]?.title : bySlug[presetSlug]?.title) || wTitles[0], 'select', wTitles, 0, 0, true],
    ['Trainer', c?.trainer || NONE, 'select', [NONE, ...trainers], 0, 0, true],
    ['Total seats', c ? String(c.seats) : '40', 'number'],
    ['Start date', c?.startDate || '', 'date'],
    ['End date', c?.endDate || '', 'date'],
    ['Mode', c?.mode || MODES[0], 'select', MODES, 0, 0, true],
    ['Status', c ? (c.status === 'Inactive' ? (c.prev || 'Open') : c.status) : 'Open', 'select', COHORT_STATUS.filter((x) => x !== 'Inactive')],
  ];
  const cCheck = (c) => (v) =>
    !v[0].trim() ? 'Cohort name is required.'
      : Number(v[3]) < 0 ? 'Seats cannot be negative.'
      : c && Number(v[3]) < filledOf(c.id) ? `This cohort already has ${filledOf(c.id)} student(s). Total seats cannot be lower.`
      : v[4] && v[5] && v[5] < v[4] ? 'End date cannot be before the start date.' : '';
  /** Workshop chosen by title. A custom (new) title creates a Draft workshop so the cohort always has a parent. */
  const resolveWorkshop = (title, seats) => {
    const t = title.trim();
    const hit = workshops.find((w) => w.title === t);
    if (hit) return hit.slug;
    const w = S.addWorkshop({ title: t, category: CATEGORIES[0], level: LEVELS[0], mode: MODES[0], price: 0, seats: Number(seats) || 40, duration: '', startDate: '', trainer: '', description: '', banner: '', status: 'Draft' });
    addAudit('Added workshop', w.title); toast(`New workshop "${w.title}" created as Draft.`);
    return w.slug;
  };
  const cRec = (v) => ({
    name: v[0].trim(), workshop: resolveWorkshop(v[1], v[3]), trainer: v[2] === NONE ? '' : v[2],
    seats: Number(v[3]) || 0, startDate: v[4], endDate: v[5], mode: v[6], status: v[7],
  });
  const addCohort = (presetSlug) => {
    if (!workshops.length) return toast('Add a workshop first. A cohort belongs to a workshop.');
    openDrawer({
      title: 'Add cohort', intro: 'Saved in this browser only. It is not published anywhere.', btn: 'Add cohort', fields: cForm(null, presetSlug), validate: cCheck(null),
      onSubmit: (v) => { const r = S.addCohort(cRec(v)); addAudit('Added cohort', r.name); toast(`"${r.name}" added.`); },
    });
  };
  const editCohort = (c) => openDrawer({
    title: `Edit cohort: ${c.name}`, btn: 'Save changes', fields: cForm(c), validate: cCheck(c),
    onSubmit: (v) => {
      const rec = cRec(v);
      S.updateCohort(c.id, c.status === 'Inactive' ? { ...rec, status: 'Inactive', prev: rec.status } : rec);
      addAudit('Edited cohort', rec.name); toast('Cohort updated.');
    },
  });
  const delCohorts = (list, done) => {
    const ns = list.reduce((a, c) => a + filledOf(c.id), 0);
    cms.confirm(
      list.length === 1 ? `Delete "${list[0].name}"?` : `Delete ${list.length} cohorts?`,
      `This removes ${list.length === 1 ? 'the cohort' : 'these cohorts'} from this browser only. This cannot be undone.` + (ns ? ` ${ns} enrolled student(s) will be removed too.` : ''),
      'Delete',
      () => {
        S.deleteCohorts(list.map((c) => c.id));
        addAudit(list.length === 1 ? 'Deleted cohort' : `Deleted ${list.length} cohorts`, list.length === 1 ? list[0].name : 'Workshops & Cohorts');
        toast(`${list.length} cohort(s) deleted.`); done && done();
      }
    );
  };
  const cohortsActive = (list, on) => {
    S.setCohortsActive(list.map((c) => c.id), on);
    addAudit(`${on ? 'Activated' : 'Deactivated'} ${list.length} cohorts`, 'Workshops & Cohorts');
    toast(`${list.length} cohort(s) ${on ? 'activated' : 'deactivated'}.`);
  };

  /* ---------------- students ---------------- */
  const cLabels = cohorts.map(cohortLabel);
  const sForm = (s, presetId) => [
    ['Student name', s?.name || '', 'text', '', 1, 0, false, 'Full name'],
    ['Email', s?.email || '', 'text', '', 0, 0, false, 'name@example.com'],
    ['Phone', s?.phone || '', 'text', '', 0, 0, false, '+91...'],
    ['Cohort', cohortLabel(byCohort[s?.cohort || presetId] || cohorts[0]), 'select', cLabels, 0, 0, true],
    ['Payment', s?.payment || 'Pending', 'select', PAYMENT_STATUS],
    ['Attendance (%)', s ? String(s.attendance) : '0', 'number'],
  ];
  const cohortByLabel = (l) => cohorts.find((c) => cohortLabel(c) === l);
  const sCheck = (s) => (v) => {
    const c = cohortByLabel(v[3]);
    return !v[0].trim() ? 'Student name is required.'
      : v[1].trim() && !/^\S+@\S+\.\S+$/.test(v[1].trim()) ? 'Enter a valid email address.'
      : Number(v[5]) < 0 || Number(v[5]) > 100 ? 'Attendance must be between 0 and 100.'
      : !c && !v[3].trim() ? 'Choose a cohort or type a new cohort name.'
      : c && (!s || s.cohort !== c.id) && filledOf(c.id) >= c.seats ? `"${c.name}" is full (${c.seats}/${c.seats} seats).` : '';
  };
  /** Cohort chosen by label. A custom (new) name creates an Open cohort (40 seats) under the given workshop. */
  const resolveCohort = (label, workshopSlug) => {
    const hit = cohortByLabel(label);
    if (hit) return hit.id;
    const slug = workshopSlug || workshops[0]?.slug || '';
    const c = S.addCohort({ name: label.trim(), workshop: slug, trainer: '', seats: 40, startDate: '', endDate: '', mode: MODES[0], status: 'Open' });
    addAudit('Added cohort', c.name); toast(`New cohort "${c.name}" created under ${bySlug[slug]?.title || 'no workshop'}.`);
    return c.id;
  };
  const sRec = (v, presetId) => ({ name: v[0].trim(), email: v[1].trim(), phone: v[2].trim(), cohort: resolveCohort(v[3], byCohort[presetId]?.workshop), payment: v[4], attendance: Number(v[5]) || 0 });
  const addStudent = (presetId) => {
    if (!cohorts.length) return toast('Add a cohort first. A student joins a cohort.');
    openDrawer({
      title: 'Add student', intro: 'Saved in this browser only.', btn: 'Add student', fields: sForm(null, presetId), validate: sCheck(null),
      onSubmit: (v) => { const r = S.addStudent({ ...sRec(v, presetId), status: 'Active' }); addAudit('Enrolled student', r.name); toast(`${r.name} enrolled.`); },
    });
  };
  const editStudent = (s) => openDrawer({
    title: `Edit student: ${s.name}`, btn: 'Save changes', fields: sForm(s), validate: sCheck(s),
    onSubmit: (v) => { const r = sRec(v, s.cohort); S.updateStudent(s.id, r); addAudit('Edited student', r.name); toast('Student updated.'); },
  });
  const transferStudent = (s) => openDrawer({
    title: `Transfer: ${s.name}`, intro: 'Move this student to another cohort.', btn: 'Transfer',
    fields: [['New cohort', cohortLabel(byCohort[s.cohort] || cohorts[0]), 'select', cLabels, 0, 0, true], ['Reason (optional)', '', 'textarea']],
    validate: (v) => { const c = cohortByLabel(v[0]); return !c && !v[0].trim() ? 'Choose a cohort or type a new cohort name.' : c && c.id !== s.cohort && filledOf(c.id) >= c.seats ? `"${c.name}" is full.` : ''; },
    onSubmit: (v) => { const id = resolveCohort(v[0], byCohort[s.cohort]?.workshop); S.updateStudent(s.id, { cohort: id }); addAudit(`Transferred ${s.name}`, v[0]); toast(`${s.name} moved.`); },
  });
  const delStudents = (list, done) => cms.confirm(
    list.length === 1 ? `Delete "${list[0].name}"?` : `Delete ${list.length} students?`,
    'This removes the enrollment from this browser only. This cannot be undone.', 'Delete',
    () => {
      S.deleteStudents(list.map((s) => s.id));
      addAudit(list.length === 1 ? 'Deleted student' : `Deleted ${list.length} students`, list.length === 1 ? list[0].name : 'Enrollments');
      toast(`${list.length} student(s) deleted.`); done && done();
    }
  );
  const studentsActive = (list, on) => {
    S.setStudentsActive(list.map((s) => s.id), on);
    addAudit(`${on ? 'Unblocked' : 'Blocked'} ${list.length} students`, 'Enrollments');
    toast(`${list.length} student(s) ${on ? 'unblocked' : 'blocked'}.`);
  };

  return {
    wm, workshops, cohorts, students, bySlug, byCohort, trainers, cohortsOf, studentsOf, filledOf, cohortLabel,
    addWorkshop, editWorkshop, delWorkshops, workshopsActive,
    addCohort, editCohort, delCohorts, cohortsActive,
    addStudent, editStudent, transferStudent, delStudents, studentsActive,
    toast,
  };
}
