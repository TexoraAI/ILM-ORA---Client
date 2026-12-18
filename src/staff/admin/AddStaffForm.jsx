"use client";
// Add staff in sample mode: department, then role, then only the fields that role needs.
import { useState } from "react";
import AdminPage from "./AdminTable";
import { ROLES, addStaff } from "../data/staffApi";
import { ASSIGNABLE, DEPT, roleNeeds } from "../data/mock/admin";
import s from "../leads/leads.module.css";
import a from "./admin.module.css";

const EMPTY = { dept: "", role: "", name: "", email: "", prods: [], max: "" };

export default function AddStaffForm() {
  const [f, setF] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const need = roleNeeds(f.role);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const toggle = (p) => set({ prods: f.prods.includes(p) ? f.prods.filter((x) => x !== p) : [...f.prods, p] });

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const r = await addStaff({ team: "super", name: "" }, { name: f.name, email: f.email, role: f.role, products: f.prods, max: f.max });
      const extra = r.ok && need.max ? ` They now receive work for: ${f.prods.join(", ")}.` : "";
      setMsg({ ok: r.ok, text: r.message + extra });
      if (r.ok) setF(EMPTY);
    } catch (e) { setMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  };

  return (
    <AdminPage title="Add staff">
      <div className={a.stack}>
        {msg ? <p className={`${a.msg} ${msg.ok ? "" : a.msgBad}`} role="status">{msg.text}</p> : null}
        <div className={a.formCard}>
          <label className={s.field}>
            <span className={s.label}>1. Department <span className={s.req}>*</span></span>
            <select className={s.select} value={f.dept} onChange={(e) => set({ dept: e.target.value, role: "", prods: [] })}>
              <option value="">Choose</option>
              {Object.keys(DEPT).map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          {f.dept ? (
            <label className={s.field}>
              <span className={s.label}>2. Role <span className={s.req}>*</span></span>
              <select className={s.select} value={f.role} onChange={(e) => set({ role: e.target.value, prods: [] })}>
                <option value="">Choose</option>
                {DEPT[f.dept].map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}
              </select>
            </label>
          ) : null}
          {f.role ? (
            <>
              <label className={s.field}>
                <span className={s.label}>Full name <span className={s.req}>*</span></span>
                <input className={s.input} value={f.name} onChange={(e) => set({ name: e.target.value })} />
              </label>
              <label className={s.field}>
                <span className={s.label}>Work email <span className={s.req}>*</span></span>
                <input className={s.input} type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} />
              </label>
            </>
          ) : null}
          {need.products ? (
            <fieldset className={a.fieldset}>
              <legend className={a.legend}>Products this person handles * (leads for these products come to them)</legend>
              <div className={a.chips}>
                {ASSIGNABLE.map((p) => (
                  <label key={p} className={a.chip}>
                    <input type="checkbox" checked={f.prods.includes(p)} onChange={() => toggle(p)} /> {p}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : need.note ? <p className={`${a.hint} ${a.wide}`}>{need.note}</p> : null}
          {need.max ? (
            <label className={s.field}>
              <span className={s.label}>Maximum workload (default 20)</span>
              <input className={s.input} type="number" min="1" value={f.max} onChange={(e) => set({ max: e.target.value })} />
            </label>
          ) : null}
          {f.role ? <div className={a.wide}><button type="button" className={s.btnPrimary} disabled={busy} onClick={submit}>Create staff</button></div> : null}
        </div>
        <p className={a.hint}>Pick the department first and only its roles appear. Then only the fields that role needs are shown. Maximum workload is the most open work a person holds at once; a full person is skipped and the work goes to the next one.</p>
      </div>
    </AdminPage>
  );
}
