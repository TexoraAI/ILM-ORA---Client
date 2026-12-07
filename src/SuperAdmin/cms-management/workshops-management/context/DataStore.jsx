'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SAMPLE_PAGES, CURRENT_USER } from '../data/sampleData';

const Ctx = createContext(null);
export const useDataStore = () => useContext(Ctx);

/** "#g Approved" -> "Approved", "!Edit|Delete" -> "" */
export const plain = (c) => {
  c = String(c);
  return c[0] === '#' ? c.slice(3) : c[0] === '!' ? '' : c;
};
export const slugify = (s) =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const uniqueSlug = (title, taken) => {
  const base = slugify(title) || 'workshop';
  let s = base, n = 2;
  while (taken.includes(s)) s = `${base}-${n++}`;
  return s;
};

/* ---------- Workshops & Cohorts (demo data, saved in this browser only) ---------- */
const WM_KEY = 'ilm_wm_wm';
export const WORKSHOP_STATUS = ['Active', 'Inactive', 'Draft'];
export const COHORT_STATUS = ['Open', 'Running', 'Closed', 'Inactive'];
export const STUDENT_STATUS = ['Active', 'Blocked'];
export const PAYMENT_STATUS = ['Paid', 'Pending'];
const W = (id, slug, title, category, level, price, duration, trainer, status) => ({
  id, slug, title, category, level, mode: 'Online', price, seats: 40, duration, startDate: '', trainer, description: '', banner: '', status,
});
const C = (id, name, workshop, trainer, seats, status) => ({
  id, name, workshop, trainer, seats, startDate: '', endDate: '', mode: 'Online', status, prev: '',
});
const S = (id, name, cohort, payment, attendance) => ({
  id, name, email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@example.com', phone: '', cohort, payment, attendance, status: 'Active',
});
const seedWm = () => ({
  workshops: [
    W('w1', 'java-full-stack', 'Java Full-Stack', 'Programming', 'Beginner', 199, '8 weeks', 'Shareef', 'Active'),
    W('w2', 'cloud-security-bootcamp', 'Cloud Security Bootcamp', 'Security', 'Intermediate', 4999, '6 weeks', 'Raghib', 'Active'),
    W('w3', 'prompt-engineering', 'Prompt Engineering', 'AI', 'Beginner', 0, '2 weeks', '', 'Draft'),
  ],
  cohorts: [
    C('c1', 'Java Batch 1', 'java-full-stack', 'Shareef', 40, 'Running'),
    C('c2', 'Java Batch 2', 'java-full-stack', 'Raghib', 40, 'Open'),
    C('c3', 'Security Batch 1', 'cloud-security-bootcamp', 'Shareef', 30, 'Open'),
  ],
  students: [
    S('s1', 'Aman Khan', 'c1', 'Paid', 92),
    S('s2', 'Priya Nair', 'c1', 'Paid', 88),
    S('s3', 'Rahul Verma', 'c2', 'Pending', 75),
  ],
});
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export function DataStoreProvider({ children }) {
  const [pages, setPages] = useState(() => structuredClone(SAMPLE_PAGES));
  const [wm, setWm] = useState(seedWm);
  const [wmReady, setWmReady] = useState(false);
  const [drawer, setDrawer] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const timer = useRef(null);
  const drawerId = useRef(0);

  useEffect(() => {
    const v = lsGet(WM_KEY, null);
    if (v && Array.isArray(v.workshops) && Array.isArray(v.cohorts)) {
      const seed = seedWm();
      setWm({ ...v, students: Array.isArray(v.students) ? v.students : seed.students });
    }
    setWmReady(true);
  }, []);
  useEffect(() => {
    if (!wmReady) return;
    try { localStorage.setItem(WM_KEY, JSON.stringify(wm)); } catch {}
  }, [wm, wmReady]);

  const toast = useCallback((m) => {
    setToastMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(''), 2600);
  }, []);

  /** update(draft => { draft.payments.blocks[0].rows.push(...) }) */
  const update = useCallback((fn) => {
    setPages((prev) => {
      const n = structuredClone(prev);
      fn(n);
      return n;
    });
  }, []);

  const addAudit = useCallback(
    (action, target) =>
      update((n) => {
        const t = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        n.audit.blocks[0].rows.unshift([t, CURRENT_USER, action, target || '']);
      }),
    [update]
  );

  const openDrawer = useCallback((cfg) => setDrawer({ ...cfg, id: ++drawerId.current }), []);
  const closeDrawer = useCallback(() => setDrawer(null), []);

  /* ---- workshops ---- */
  const addWorkshop = useCallback((w) => {
    const rec = { ...w, id: newId('w'), slug: uniqueSlug(w.slug || w.title, wm.workshops.map((x) => x.slug)) };
    setWm((p) => ({ ...p, workshops: [rec, ...p.workshops] }));
    return rec;
  }, [wm.workshops]);
  const updateWorkshop = useCallback((id, patch) =>
    setWm((p) => ({ ...p, workshops: p.workshops.map((x) => (x.id === id ? { ...x, ...patch } : x)) })), []);
  const setWorkshopsActive = useCallback((ids, on) => {
    const s = new Set(ids);
    setWm((p) => ({ ...p, workshops: p.workshops.map((x) => (s.has(x.id) ? { ...x, status: on ? 'Active' : 'Inactive' } : x)) }));
  }, []);
  /** Deleting a workshop also removes its cohorts and their students. Returns { cohorts, students } removed. */
  const deleteWorkshops = useCallback((ids) => {
    const s = new Set(ids);
    const slugsGone = new Set(wm.workshops.filter((x) => s.has(x.id)).map((x) => x.slug));
    const cGone = new Set(wm.cohorts.filter((c) => slugsGone.has(c.workshop)).map((c) => c.id));
    const sGone = wm.students.filter((st) => cGone.has(st.cohort)).length;
    setWm((p) => ({
      workshops: p.workshops.filter((x) => !s.has(x.id)),
      cohorts: p.cohorts.filter((c) => !cGone.has(c.id)),
      students: p.students.filter((st) => !cGone.has(st.cohort)),
    }));
    return { cohorts: cGone.size, students: sGone };
  }, [wm]);

  /* ---- cohorts ---- */
  const addCohort = useCallback((c) => {
    const rec = { prev: '', ...c, id: newId('c') };
    setWm((p) => ({ ...p, cohorts: [rec, ...p.cohorts] }));
    return rec;
  }, []);
  const updateCohort = useCallback((id, patch) =>
    setWm((p) => ({ ...p, cohorts: p.cohorts.map((x) => (x.id === id ? { ...x, ...patch } : x)) })), []);
  const setCohortsActive = useCallback((ids, on) => {
    const s = new Set(ids);
    setWm((p) => ({
      ...p,
      cohorts: p.cohorts.map((x) => {
        if (!s.has(x.id)) return x;
        if (on) return x.status === 'Inactive' ? { ...x, status: x.prev || 'Open', prev: '' } : x;
        return x.status === 'Inactive' ? x : { ...x, prev: x.status, status: 'Inactive' };
      }),
    }));
  }, []);
  /** Deleting a cohort also removes its students. Returns the number of students removed. */
  const deleteCohorts = useCallback((ids) => {
    const s = new Set(ids);
    const n = wm.students.filter((st) => s.has(st.cohort)).length;
    setWm((p) => ({ ...p, cohorts: p.cohorts.filter((x) => !s.has(x.id)), students: p.students.filter((st) => !s.has(st.cohort)) }));
    return n;
  }, [wm.students]);

  /* ---- students ---- */
  const addStudent = useCallback((st) => {
    const rec = { ...st, id: newId('s') };
    setWm((p) => ({ ...p, students: [rec, ...p.students] }));
    return rec;
  }, []);
  const updateStudent = useCallback((id, patch) =>
    setWm((p) => ({ ...p, students: p.students.map((x) => (x.id === id ? { ...x, ...patch } : x)) })), []);
  const setStudentsActive = useCallback((ids, on) => {
    const s = new Set(ids);
    setWm((p) => ({ ...p, students: p.students.map((x) => (s.has(x.id) ? { ...x, status: on ? 'Active' : 'Blocked' } : x)) }));
  }, []);
  const deleteStudents = useCallback((ids) => {
    const s = new Set(ids);
    setWm((p) => ({ ...p, students: p.students.filter((x) => !s.has(x.id)) }));
  }, []);

  const programs = useMemo(
    () => wm.workshops.map((w) => ({ slug: w.slug, title: w.title, status: w.status, price: Number(w.price) ? `Rs ${Number(w.price).toLocaleString('en-IN')}` : 'Free' })),
    [wm.workshops]
  );

  const value = {
    user: CURRENT_USER,
    pages, update, programs,
    wm, addWorkshop, updateWorkshop, setWorkshopsActive, deleteWorkshops,
    addCohort, updateCohort, setCohortsActive, deleteCohorts,
    addStudent, updateStudent, setStudentsActive, deleteStudents,
    addAudit, toast, toastMsg,
    drawer, openDrawer, closeDrawer,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
