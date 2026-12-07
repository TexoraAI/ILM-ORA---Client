'use client';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { downloadCsv } from './Grid';

/**
 * Registrations: public Workshops page se aaye registrations + leads (sirf email dene wale).
 *
 * DATA SOURCE
 *  - USE_API = false : public page ka mock data (localStorage `ilm_regs`, `ilm_leads`). Sirf usi browser mein dikhta hai.
 *  - USE_API = true  : Spring Boot se
 *        GET {API_BASE}/admin/workshop-registrations   -> [{ id, name, email, phone, slug, workshopTitle, amount, paid, status, country, address, promo, createdAt }]
 *        GET {API_BASE}/admin/workshop-leads           -> [{ id, email, slug, workshopTitle, status, createdAt }]
 *    Card number kabhi store/show nahi hota.
 */
const USE_API = false;
const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

/* ---------- DUMMY DATA (sirf preview ke liye). USE_API = true karte hi apne aap band ho jaata hai. ---------- */
const D = (days, h = 11) => Date.now() - days * 864e5 - h * 36e5;
const SAMPLE_REGS = [
  { id: 'ILM-A1B2C3', name: 'Priya Sharma', email: 'priya.sharma@example.com', phone: '9876543210', slug: 'ethical-hacking-bootcamp', workshopTitle: 'Ethical Hacking Bootcamp', amount: 5999, paid: true, country: 'India', address: 'Patna, Bihar', promo: '', createdAt: D(0, 2) },
  { id: 'ILM-D4E5F6', name: 'Aman Khan', email: 'aman.khan@example.com', phone: '9123456780', slug: 'fullstack-nextjs-launchpad', workshopTitle: 'Full-stack web apps launchpad', amount: 3149, paid: true, country: 'India', address: 'Sasaram, Bihar', promo: 'ILMORA10', createdAt: D(0, 6) },
  { id: 'ILM-G7H8I9', name: 'Neha Verma', email: 'neha.verma@example.com', phone: '9988776655', slug: 'prompt-engineering-masterclass', workshopTitle: 'Prompt engineering masterclass', amount: 0, paid: false, country: 'India', address: '', promo: '', createdAt: D(1, 3) },
  { id: 'ILM-J1K2L3', name: 'Rahul Singh', email: 'rahul.singh@example.com', phone: '9012345678', slug: 'cloud-security-bootcamp', workshopTitle: 'Cloud Security Bootcamp', amount: 4999, paid: true, country: 'India', address: 'Delhi', promo: '', createdAt: D(2, 5) },
  { id: 'ILM-M4N5O6', name: 'Sara Ali', email: 'sara.ali@example.com', phone: '9871203456', slug: 'phishing-defence-workshop', workshopTitle: 'Phishing defence workshop', amount: 0, paid: false, country: 'United Arab Emirates', address: 'Dubai', promo: '', createdAt: D(3, 8) },
  { id: 'ILM-P7Q8R9', name: 'Vikas Kumar', email: 'vikas.kumar@example.com', phone: '9345678901', slug: 'ethical-hacking-bootcamp', workshopTitle: 'Ethical Hacking Bootcamp', amount: 5999, paid: true, country: 'India', address: 'Ranchi, Jharkhand', promo: '', createdAt: D(4, 1) },
  { id: 'ILM-S1T2U3', name: 'Ananya Das', email: 'ananya.das@example.com', phone: '9456123780', slug: 'ai-agents-from-scratch', workshopTitle: 'Build AI agents from scratch', amount: 2999, paid: true, country: 'Singapore', address: 'Singapore', promo: '', createdAt: D(5, 4) },
  { id: 'ILM-V4W5X6', name: 'Mohd Raghib', email: 'raghib.m@example.com', phone: '9567890123', slug: 'git-and-ci-for-teams', workshopTitle: 'Git and CI for teams', amount: 0, paid: false, country: 'India', address: '', promo: '', createdAt: D(6, 9) },
].map((r) => ({ ...r, sample: true }));
const SAMPLE_LEADS = [
  { id: 'L-s1', email: 'karan.mehta@example.com', slug: 'ethical-hacking-bootcamp', workshopTitle: 'Ethical Hacking Bootcamp', createdAt: D(0, 1) },
  { id: 'L-s2', email: 'sneha.rao@example.com', slug: 'cloud-security-bootcamp', workshopTitle: 'Cloud Security Bootcamp', createdAt: D(1, 7) },
  { id: 'L-s3', email: 'imran.sheikh@example.com', slug: 'fullstack-nextjs-launchpad', workshopTitle: 'Full-stack web apps launchpad', createdAt: D(2, 2) },
  { id: 'L-s4', email: 'pooja.jain@example.com', slug: 'ai-agents-from-scratch', workshopTitle: 'Build AI agents from scratch', createdAt: D(3, 10) },
  { id: 'L-s5', email: 'deepak.yadav@example.com', slug: 'soc-observability-bootcamp', workshopTitle: 'SOC and Observability Bootcamp', createdAt: D(5, 3) },
].map((l) => ({ ...l, status: 'Lead', sample: true }));

const lsGet = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const lsMap = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch { return {}; } };
const gmailLink = (l) => `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(l.email)}&su=${encodeURIComponent('Complete your registration: ' + (l.workshopTitle || 'ILM ORA workshop'))}&body=${encodeURIComponent('Hi,\n\nYou started registering for ' + (l.workshopTitle || 'our workshop') + ' on ILM ORA but did not finish. Seats are limited, you can complete your registration here: ' + (typeof window !== 'undefined' ? window.location.origin : '') + '/workshops/register/' + String(l.slug || '').split('-').join('/') + '\n\nRegards,\nILM ORA Team')}`;
const money = (n) => (Number(n) ? `Rs ${Number(n).toLocaleString('en-IN')}` : 'Free');
const when = (t) => (t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-');
const dayKey = (t) => new Date(t).toISOString().slice(0, 10);

async function apiGet(path) {
  let token = null;
  try { token = localStorage.getItem('token'); } catch {}
  const r = await fetch(API_BASE + path, { credentials: 'include', headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!r.ok) throw new Error(r.status === 403 ? 'Only Super Admin can view this.' : 'Could not load data.');
  return r.json();
}

export default function Registrations() {
  const [tab, setTab] = useState('regs');
  const [regs, setRegs] = useState([]);
  const [leads, setLeads] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [ws, setWs] = useState('all');
  const [pay, setPay] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState('');
  const copy = (t) => { try { navigator.clipboard.writeText(t); setCopied(t); setTimeout(() => setCopied(''), 1500); } catch {} };
  const [done, setDone] = useState({}); // lead id -> true (contacted)
  useEffect(() => { setDone(lsMap('ilm_leads_contacted')); }, []);
  const mark = (id) => setDone((m) => { const n = { ...m }; n[id] ? delete n[id] : (n[id] = true); try { localStorage.setItem('ilm_leads_contacted', JSON.stringify(n)); } catch {} return n; });

  const load = useCallback(async () => {
    setErr('');
    try {
      if (USE_API) {
        const [r, l] = await Promise.all([apiGet('/admin/workshop-registrations'), apiGet('/admin/workshop-leads')]);
        setRegs(r); setLeads(l);
      } else {
        setRegs([...lsGet('ilm_regs'), ...SAMPLE_REGS]); setLeads([...lsGet('ilm_leads'), ...SAMPLE_LEADS]);
      }
    } catch (e) { setErr(e.message); }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    window.addEventListener('storage', load);
    window.addEventListener('focus', load);
    return () => { window.removeEventListener('storage', load); window.removeEventListener('focus', load); };
  }, [load]);

  const rows = useMemo(() => [...regs].sort((a, b) => b.createdAt - a.createdAt), [regs]);
  const leadRows = useMemo(() => [...leads].filter((l) => l.status !== 'Converted').sort((a, b) => b.createdAt - a.createdAt), [leads]);
  const workshops = useMemo(() => [...new Set([...rows, ...leadRows].map((r) => r.workshopTitle || r.slug).filter(Boolean))], [rows, leadRows]);

  const match = (r) => {
    const t = q.trim().toLowerCase();
    if (t && !`${r.id} ${r.name || ''} ${r.email || ''} ${r.phone || ''} ${r.workshopTitle || r.slug || ''}`.toLowerCase().includes(t)) return false;
    if (ws !== 'all' && (r.workshopTitle || r.slug) !== ws) return false;
    if (from && dayKey(r.createdAt) < from) return false;
    if (to && dayKey(r.createdAt) > to) return false;
    return true;
  };
  const shownRegs = rows.filter((r) => match(r) && (pay === 'all' || (pay === 'paid' ? r.paid : !r.paid)));
  const shownLeads = leadRows.filter(match);

  const paidN = rows.filter((r) => r.paid).length;
  const revenue = rows.reduce((n, r) => n + (r.paid ? Number(r.amount) || 0 : 0), 0);
  const today = dayKey(Date.now());
  const stats = [
    ['Registrations', rows.length], ['Paid', paidN], ['Free', rows.length - paidN],
    ['Revenue', money(revenue)], ['Today', rows.filter((r) => dayKey(r.createdAt) === today).length], ['Open leads', leadRows.filter((l) => !done[l.id]).length],
  ];

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (tab === 'regs') {
      downloadCsv(`workshop-registrations-${stamp}.csv`,
        ['Booking ID', 'Name', 'Email', 'Phone', 'Workshop', 'Amount (Rs)', 'Payment', 'Country', 'Address', 'Promo', 'Registered on'],
        shownRegs.map((r) => [r.id, r.name, r.email, r.phone, r.workshopTitle || r.slug, r.amount, r.paid ? 'Paid' : 'Free', r.country || '', r.address || '', r.promo || '', when(r.createdAt)]));
    } else {
      downloadCsv(`workshop-leads-${stamp}.csv`, ['Email', 'Workshop', 'Captured on', 'Status'],
        shownLeads.map((l) => [l.email, l.workshopTitle || l.slug, when(l.createdAt), done[l.id] ? 'Contacted' : 'New lead']));
    }
  };

  const reset = () => { setQ(''); setWs('all'); setPay('all'); setFrom(''); setTo(''); };
  const list = tab === 'regs' ? shownRegs : shownLeads;
  const total = tab === 'regs' ? rows.length : leadRows.length;

  return (
    <div className="wc">
      <div className="head">
        <div>
          <h1>Registrations</h1>
          <p className="sub">Everyone who registers from the public Workshops page. Leads are people who entered an email but did not finish.</p>
        </div>
        <button type="button" className="wm-btn" onClick={load}>Refresh</button>
      </div>

      <div className="stats">
        {stats.map(([l, v]) => <div key={l} className="st"><div><b>{v}</b><span>{l}</span></div></div>)}
      </div>

      {err && <div className="wm-card"><p className="wm-help" role="alert">{err}</p></div>}

      <section className="wm-card">
        <div className="wm-row" style={{ gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <button type="button" className={'wm-btn' + (tab === 'regs' ? ' primary' : '')} onClick={() => { setTab('regs'); setOpen(null); }}>Registrations ({rows.length})</button>
          <button type="button" className={'wm-btn' + (tab === 'leads' ? ' primary' : '')} onClick={() => { setTab('leads'); setOpen(null); }}>Leads ({leadRows.filter((l) => !done[l.id]).length})</button>
        </div>

        <div className="pm-tools wc-tools">
          <input className="wm-in" placeholder="Search name, email, phone, ID" aria-label="Search" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="wm-in" aria-label="Filter by workshop" value={ws} onChange={(e) => setWs(e.target.value)}>
            <option value="all">All workshops</option>
            {workshops.map((w) => <option key={w}>{w}</option>)}
          </select>
          {tab === 'regs' && (
            <select className="wm-in" aria-label="Filter by payment" value={pay} onChange={(e) => setPay(e.target.value)}>
              <option value="all">Free and paid</option><option value="paid">Paid</option><option value="free">Free</option>
            </select>
          )}
          <input className="wm-in" type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="wm-in" type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} />
          <button type="button" className="wm-btn" onClick={reset}>Reset</button>
          <button type="button" className="wm-btn" onClick={exportCsv} disabled={!list.length}>Export CSV</button>
        </div>

        <div className="pm-tw">
          {tab === 'regs' ? (
            <table>
              <thead><tr><th>Booking ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Workshop</th><th>Amount</th><th>Payment</th><th>Registered on</th><th style={{ textAlign: 'right' }}>Details</th></tr></thead>
              <tbody>
                {shownRegs.map((r) => (
                  <Fragment key={r.id}>
                    <tr>
                      <td data-l="Booking ID"><span className="pm-name">{r.id}</span>{r.sample && <span className="pm-slug" style={{ display: 'block' }}>Sample</span>}</td>
                      <td data-l="Name">{r.name || '-'}</td>
                      <td data-l="Email">{r.email}</td>
                      <td data-l="Phone">{r.phone || '-'}</td>
                      <td data-l="Workshop">{r.workshopTitle || r.slug}</td>
                      <td data-l="Amount">{money(r.amount)}</td>
                      <td data-l="Payment"><span className={`b b-${r.paid ? 'g' : 'b'}`}>{r.paid ? 'Paid' : 'Free'}</span></td>
                      <td data-l="Registered on">{when(r.createdAt)}</td>
                      <td><div className="pm-act"><button type="button" className="wm-btn sm" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Hide' : 'View'}</button></div></td>
                    </tr>
                    {open === r.id && (
                      <tr>
                        <td colSpan={9}>
                          <div className="wm-help" style={{ display: 'grid', gap: 4, padding: '6px 2px' }}>
                            <span><b>Country:</b> {r.country || '-'}</span>
                            <span><b>Address:</b> {r.address || '-'}</span>
                            <span><b>Promo code:</b> {r.promo || '-'}</span>
                            <span><b>Workshop slug:</b> {r.slug}</span>
                            <span><b>Source:</b> Public Workshops page</span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
                {!shownRegs.length && <tr><td colSpan={9}><div className="wm-empty">{loading ? 'Loading...' : rows.length ? 'No registrations match your filters.' : 'No registrations yet. They appear here as soon as someone registers on the public page.'}</div></td></tr>}
              </tbody>
            </table>
          ) : (
            <table>
              <thead><tr><th>Email</th><th>Workshop</th><th>Captured on</th><th>Status</th><th style={{ textAlign: 'right' }}>Follow up</th></tr></thead>
              <tbody>
                {shownLeads.map((l) => (
                  <tr key={l.id}>
                    <td data-l="Email">{l.email}{l.sample && <span className="pm-slug" style={{ display: 'block' }}>Sample</span>}</td>
                    <td data-l="Workshop">{l.workshopTitle || l.slug}</td>
                    <td data-l="Captured on">{when(l.createdAt)}</td>
                    <td data-l="Status"><span className={`b b-${done[l.id] ? 'g' : 'y'}`}>{done[l.id] ? 'Contacted' : 'New lead'}</span></td>
                    <td><div className="pm-act"><button type="button" className="wm-btn sm" onClick={() => mark(l.id)}>{done[l.id] ? 'Undo' : 'Mark contacted'}</button><a className="wm-btn sm" target="_blank" rel="noopener noreferrer" href={gmailLink(l)}>Email</a><button type="button" className="wm-btn sm" onClick={() => copy(l.email)}>{copied === l.email ? 'Copied' : 'Copy'}</button></div></td>
                  </tr>
                ))}
                {!shownLeads.length && <tr><td colSpan={5}><div className="wm-empty">{loading ? 'Loading...' : leadRows.length ? 'No leads match your filters.' : 'No open leads.'}</div></td></tr>}
              </tbody>
            </table>
          )}
        </div>
        <div className="pm-foot"><span /><span>Showing {list.length} of {total}</span></div>
      </section>

      {!USE_API && <p className="note">Sample data is shown for preview. Real registrations made in this browser appear too. Set USE_API = true to show real data from the backend (samples switch off automatically).</p>}
    </div>
  );
}