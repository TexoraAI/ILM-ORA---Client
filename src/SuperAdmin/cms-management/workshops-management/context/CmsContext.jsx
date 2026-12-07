'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CMS_SCHEMA, SECTIONS, sectionById } from '../data/cmsSchema';
import { useDataStore } from './DataStore';

const Ctx = createContext(null);
export const useCms = () => useContext(Ctx);

const K = { d: 'ilm_wm_draft', p: 'ilm_wm_pub', v: 'ilm_wm_ver', m: 'ilm_wm_media', t: 'ilm_wm_meta' };
export const MR = {
  image: { t: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'], mb: 5, l: 'JPG, PNG, WebP or SVG up to 5 MB' },
  video: { t: ['video/mp4', 'video/webm'], mb: 100, l: 'MP4 or WebM up to 100 MB' },
};
export const PUBLIC_URL = '/Ilmora-workshops';

const clone = (o) => JSON.parse(JSON.stringify(o));
const lsGet = (k, d) => {
  try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; }
};
const lsSet = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
};
export const MOVE = (a, f, t) => {
  if (t < 0 || t >= a.length) return a;
  const n = [...a];
  const [x] = n.splice(f, 1);
  n.splice(t, 0, x);
  return n;
};
const byPath = (root, path) => path.split('/').reduce((o, k) => (o == null ? o : o[k]), root);
const dflt = (fs) =>
  Object.fromEntries(
    fs.map((f) => [
      f.key,
      f.type === 'toggle' ? !!f.default
        : ['list', 'tags', 'programs'].includes(f.type) ? []
        : f.type === 'number' ? 0 : '',
    ])
  );
function fieldFor(p) {
  const a = p.split('/');
  let fs = a[0] === 'seo' ? CMS_SCHEMA.seoFields : sectionById(a[1]).fields, f;
  for (let i = a[0] === 'seo' ? 1 : 3; i < a.length; i++) {
    if (/^\d+$/.test(a[i])) continue;
    f = fs.find((x) => x.key === a[i]);
    if (f && f.fields) fs = f.fields;
  }
  return f;
}

const seed = () => ({
  order: SECTIONS.map((s) => s.id),
  sections: Object.fromEntries(SECTIONS.map((s) => [s.id, { enabled: true, data: clone(s.seed) }])),
  seo: clone(CMS_SCHEMA.seo),
});
const norm = (c) => {
  const b = seed();
  const o = { order: [], sections: {}, seo: { ...b.seo, ...((c && c.seo) || {}) } };
  SECTIONS.forEach((s) => {
    const x = c && c.sections && c.sections[s.id];
    o.sections[s.id] = x
      ? { enabled: x.enabled !== false, data: { ...clone(s.seed), ...(x.data || {}) } }
      : b.sections[s.id];
  });
  const od = ((c && c.order) || []).filter((i) => o.sections[i]);
  o.order = [...od, ...b.order.filter((i) => !od.includes(i))];
  return o;
};

export function CmsProvider({ children }) {
  const { programs, toast, addAudit, user } = useDataStore();
  const [draft, setDraft] = useState(seed);
  const [saved, setSaved] = useState(() => JSON.stringify(seed()));
  const [pub, setPub] = useState(null);
  const [meta, setMeta] = useState({});
  const [media, setMedia] = useState([]);
  const [versions, setVersions] = useState([]);
  const [modal, setModal] = useState(null);
  const [note, setNote] = useState('');
  const [sel, setSel] = useState('hero');
  const [hydrated, setHydrated] = useState(false);

  // localStorage (demo mode) -> state, client side only
  useEffect(() => {
    const c = norm(lsGet(K.d, null));
    setDraft(c);
    setSaved(JSON.stringify(c));
    const p = lsGet(K.p, null);
    setPub(p ? norm(p) : null);
    setMeta(lsGet(K.t, {}));
    setMedia(lsGet(K.m, []));
    setVersions(lsGet(K.v, []));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !lsSet(K.m, media)) toast('Browser storage full: use smaller files.');
  }, [media, hydrated, toast]);

  const dirty = useMemo(() => JSON.stringify(draft) !== saved, [draft, saved]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const edit = useCallback((fn) => setDraft((prev) => { const n = clone(prev); fn(n); return n; }), []);
  const getP = useCallback((p) => byPath(draft, p), [draft]);
  const setP = useCallback((p, v) => edit((n) => {
    const a = p.split('/'), l = a.pop();
    byPath(n, a.join('/'))[l] = v;
  }), [edit]);

  const changed = useCallback(
    (id) =>
      !pub ||
      JSON.stringify(pub.sections[id]) !== JSON.stringify(draft.sections[id]) ||
      pub.order.indexOf(id) !== draft.order.indexOf(id),
    [pub, draft]
  );
  const unpublished = useMemo(() => draft.order.filter(changed).length, [draft, changed]);

  const validate = useCallback(() => {
    const c = draft, e = [], w = [];
    const D = (id) => c.sections[id].data, on = (id) => c.sections[id].enabled;
    if (on('hero') && !(D('hero').headline || '').trim()) e.push('Hero: headline is required.');
    if (on('whyNow') && D('whyNow').items.length && !(D('whyNow').source || '').trim()) e.push('Why now: statistics need a cited source.');
    if (on('faq')) D('faq').items.filter((x) => x.visible !== false).forEach((x, i) => {
      if (!x.question.trim() || !x.answer.trim()) e.push(`FAQ #${i + 1}: question and answer are both required.`);
    });
    if (on('mentors')) D('mentors').items.filter((x) => x.active !== false).forEach((x, i) => {
      if (!x.name.trim()) e.push(`Mentor #${i + 1}: name is required.`);
    });
    if (on('wallOfLove')) D('wallOfLove').items.forEach((x, i) => {
      if (x.visible !== false && !x.text.trim() && !x.youtube.trim()) e.push(`Testimonial #${i + 1}: add feedback text or a video.`);
      if (x.rating && (x.rating < 1 || x.rating > 5)) e.push(`Testimonial #${i + 1}: rating must be 1 to 5.`);
    });
    const o = D('offer');
    if (on('offer') && Number(o.price) > Number(o.original) && Number(o.original) > 0) w.push('Offer: offer price is higher than the original price.');
    if (on('offer') && o.registerSlug && !programs.some((p) => p.slug === o.registerSlug)) w.push(`Offer: "${o.registerSlug}" is not in Workshops & Cohorts.`);
    const u = on('wallOfLove') ? D('wallOfLove').items.filter((x) => x.visible !== false && !x.verified).length : 0;
    if (u) w.push(`${u} testimonial(s) not verified. They are labelled "Sample" publicly.`);
    if (!c.seo.title.trim()) w.push('SEO: page title is empty.');
    return { e, w };
  }, [draft, programs]);

  /* ---- section list ---- */
  const moveSection = (id, d) => edit((n) => { const i = n.order.indexOf(id); n.order = MOVE(n.order, i, i + d); });
  const toggleSection = (id, v) => edit((n) => { n.sections[id].enabled = v; });
  const resetSection = (id) => edit((n) => { n.sections[id].data = clone(sectionById(id).seed); });

  /* ---- list / tags / programs fields ---- */
  const moveItem = (p, i, d) => edit((n) => { const a = byPath(n, p.split('/').slice(0, -1).join('/')), l = p.split('/').pop(); a[l] = MOVE(a[l], i, i + d); });
  const dupItem = (p, i) => edit((n) => { byPath(n, p).splice(i + 1, 0, clone(byPath(n, p)[i])); });
  const removeItem = (p, i) => edit((n) => { byPath(n, p).splice(i, 1); });
  const addItem = (p) => edit((n) => { byPath(n, p).push(dflt(fieldFor(p).fields)); });
  const removeValue = (p, v) => setP(p, (byPath(draft, p) || []).filter((x) => x !== v));
  const addValue = (p, v) => edit((n) => { const a = byPath(n, p); if (!a.includes(v)) a.push(v); });

  /* ---- dialogs ---- */
  const confirm = (title, text, ok, run) => setModal({ t: 'confirm', title, text, ok, run });
  const openPicker = (kind, path) => setModal({ t: 'pick', kind, path });
  const closeModal = () => setModal(null);

  /* ---- media library ---- */
  const upload = (files, alt, cb) => {
    [...files].forEach((f) => {
      const k = f.type.startsWith('video') ? 'video' : 'image', r = MR[k];
      let bad = '';
      if (!r.t.includes(f.type)) bad = `Unsupported format. Use ${r.l}.`;
      else if (f.size > r.mb * 1048576) bad = `File too large. ${r.l}.`;
      else if (f.size > 1.5 * 1048576) bad = 'Demo mode: use files under 1.5 MB.';
      if (bad) return toast(`${f.name}: ${bad}`);
      const fr = new FileReader();
      fr.onload = () => {
        const m = { id: 'm' + Date.now() + Math.random().toString(36).slice(2, 5), kind: k, name: f.name, type: f.type, size: f.size, url: fr.result, alt: alt || '', at: Date.now() };
        setMedia((prev) => [m, ...prev]);
        toast(`${f.name} uploaded.`);
        cb && cb(m);
      };
      fr.readAsDataURL(f);
    });
  };
  const setAlt = (id, alt) => { setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, alt } : m))); toast('Alt text saved.'); };
  const deleteMedia = (id) => confirm('Delete this media?', 'Pages still using it will show the built-in default.', 'Delete', () => setMedia((prev) => prev.filter((m) => m.id !== id)));
  const pickMedia = (id) => {
    const m = media.find((x) => x.id === id);
    if (modal && modal.path) setP(modal.path, m.url);
    setModal(null);
  };

  /* ---- draft / publish / versions ---- */
  const touchMeta = (extra = {}) => {
    const m = { ...meta, lastUpdated: Date.now(), lastEditor: user, ...extra };
    setMeta(m); lsSet(K.t, m); return m;
  };
  const saveDraft = (quiet) => {
    lsSet(K.d, draft); setSaved(JSON.stringify(draft)); touchMeta();
    addAudit('Saved Workshops draft', 'Workshops Management');
    if (!quiet) toast('Draft saved. Public page unchanged until you publish.');
  };
  const publish = () => {
    const v = { id: 'v' + Date.now(), at: Date.now(), editor: user, note, content: clone(draft) };
    const nv = [v, ...versions].slice(0, 20);
    setVersions(nv); lsSet(K.v, nv);
    lsSet(K.p, draft); setPub(clone(draft));
    lsSet(K.d, draft); setSaved(JSON.stringify(draft));
    touchMeta({ lastPublished: v.at });
    addAudit('Published Workshops page', note || 'Workshops Management');
    setNote(''); setModal(null);
    toast('Published. The public Workshops page now shows the new content.');
  };
  const openPreview = () => { if (dirty) saveDraft(true); setModal({ t: 'prev' }); };
  const openPublish = () => setModal({ t: 'pub' });
  const revert = () => confirm('Revert draft to the published version?', 'All unpublished draft changes will be lost.', 'Revert draft', () => {
    if (!pub) return toast('Nothing has been published yet.');
    setDraft(norm(pub)); toast('Draft reverted. Save draft to keep it.');
  });
  const restore = (vid, after) => {
    const v = versions.find((x) => x.id === vid);
    confirm(`Restore version from ${tsFmt(v.at)}?`, 'Loaded into your draft. Public page changes only after you publish.', 'Restore to draft', () => {
      setDraft(norm(v.content)); toast('Version restored into draft. Review, then publish.'); after && after();
    });
  };

  const value = {
    draft, pub, meta, media, versions, modal, note, setNote, sel, setSel, dirty, unpublished,
    programs, getP, setP, changed, validate,
    moveSection, toggleSection, resetSection,
    moveItem, dupItem, removeItem, addItem, removeValue, addValue,
    confirm, openPicker, closeModal, upload, setAlt, deleteMedia, pickMedia,
    saveDraft, publish, openPreview, openPublish, revert, restore,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const tsFmt = (t) =>
  t ? new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Never';
