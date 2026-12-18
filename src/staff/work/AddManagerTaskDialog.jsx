"use client";
// "Add task": POST /manager-tasks, or /manager-tasks/bulk for everyone who covers a product.
// The optional link list depends on the role; the server checks the link again (403 for a wrong type).
import { useState } from "react";
import { DialogShell } from "@/staff/leads/StageDialog";
import { listLeads } from "@/staff/leads/leadsApi";
import { listAll as listOnboardings } from "@/staff/onboarding/onboardingApi";
import { listAll as listIssues } from "@/staff/service/issuesApi";
import { useStaff } from "@/staff/StaffContext";
import { useCrmFlags } from "@/staff/data/crmFlags";
import { PRODUCT_LABELS, errText, useLoad } from "@/staff/shared/apiUi";
import { createBulkTasks, createManagerTask, listAssignable } from "./managerTasksApi";
import s from "@/staff/leads/leads.module.css";

const rowsOf = (d) => (Array.isArray(d) ? d : d?.content || d?.items || []);
const LINKS = {
  leadId: { label: "Lead", load: (q) => listLeads({ q, page: 0, size: 100 }), name: (r) => r.companyName },
  onboardingId: { label: "Onboarding", load: () => listOnboardings(undefined, 0, 100), name: (r) => r.company },
  issueId: { label: "Issue", load: () => listIssues({ page: 0, size: 100 }), name: (r) => `${r.organizationName}: ${r.summary}` },
};

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function LinkPicker({ type, value, onChange, disabled }) {
  const [q, setQ] = useState("");
  const { data, error, loading } = useLoad(() => LINKS[type].load(q.trim() || undefined), [type, q]);
  const rows = rowsOf(data);
  return (
    <div className={s.field}>
      {type === "leadId" ? (
        <input className={s.input} aria-label="Search leads" placeholder="Search leads" value={q} disabled={disabled} onChange={(e) => { setQ(e.target.value); onChange(""); }} />
      ) : null}
      <select className={s.select} aria-label={LINKS[type].label} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        <option value="">{loading ? "Loading…" : rows.length ? `Choose: ${LINKS[type].label.toLowerCase()}` : "Nothing found"}</option>
        {rows.map((r) => <option key={r.id} value={r.id}>{LINKS[type].name(r) || r.id}</option>)}
      </select>
      {error ? <span className={s.fieldError}>{error}</span> : null}
    </div>
  );
}

export default function AddManagerTaskDialog({ onClose, onDone }) {
  const { isSuperAdmin, roleCodes } = useStaff();
  const flags = useCrmFlags();
  const has = (code) => isSuperAdmin || roleCodes.includes(code);
  const linkTypes = [
    has("SALES_MANAGER") && "leadId",
    has("ONBOARDING_MANAGER") && flags.onboarding && "onboardingId",
    has("SERVICE_MANAGER") && flags.issues && "issueId",
  ].filter(Boolean);

  const [f, setF] = useState({ title: "", note: "", dueDate: "", product: "", assigneeId: "", everyone: false, linkType: "", linkId: "" });
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const set = (changes) => { setMessage(""); setF((old) => ({ ...old, ...changes })); };
  const people = useLoad(() => listAssignable(f.product), [f.product]);
  const dirty = Boolean(f.title || f.note || f.dueDate);

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const missing = !f.title.trim() ? "Enter a title."
      : !f.dueDate ? "Pick a due date."
      : f.everyone && !f.product ? "Choose a product first."
      : !f.everyone && !f.assigneeId ? "Choose who does the task."
      : "";
    if (missing) { setMessage(missing); return; }
    const body = { title: f.title.trim(), note: f.note.trim(), dueDate: f.dueDate, product: f.product };
    if (f.linkType && f.linkId) body[f.linkType] = f.linkId;
    setSending(true);
    try {
      if (f.everyone) {
        const batch = await createBulkTasks(body);
        onDone(`${batch.count} ${batch.count === 1 ? "task" : "tasks"} added.`);
      } else {
        await createManagerTask({ ...body, assigneeId: Number(f.assigneeId) });
        onDone("Task added.");
      }
    } catch (err) {
      setMessage(errText(err));
      setSending(false);
    }
  };

  const footer = (
    <>
      <button type="button" className={s.btnGhost} onClick={onClose} disabled={sending}>Cancel</button>
      <button type="submit" className={s.btnPrimary} disabled={sending}>{sending ? "Saving…" : "Add task"}</button>
    </>
  );

  return (
    <DialogShell title="Add task" onClose={onClose} busy={sending} dirty={dirty} onSubmit={submit} footer={footer}>
      {message ? <div className={s.dialogError} role="alert">{message}</div> : null}
      <div className={s.formGrid}>
        <label className={`${s.field} ${s.fieldFull}`}>
          <span className={s.label}>Title</span>
          <input className={s.input} value={f.title} disabled={sending} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className={`${s.field} ${s.fieldFull}`}>
          <span className={s.label}>Note (optional)</span>
          <textarea className={`${s.input} ${s.textarea}`} value={f.note} disabled={sending} onChange={(e) => set({ note: e.target.value })} />
        </label>
        <label className={s.field}>
          <span className={s.label}>Due date</span>
          <input type="date" className={s.input} min={today()} value={f.dueDate} disabled={sending} onChange={(e) => set({ dueDate: e.target.value })} />
        </label>
        <label className={s.field}>
          <span className={s.label}>Product (optional)</span>
          <select className={s.select} value={f.product} disabled={sending} onChange={(e) => set({ product: e.target.value, assigneeId: "" })}>
            <option value="">No product</option>
            {Object.entries(PRODUCT_LABELS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </label>
        <label className={`${s.toggle} ${s.fieldFull}`}>
          <input type="checkbox" checked={f.everyone} disabled={sending} onChange={(e) => set({ everyone: e.target.checked })} />
          <span>Everyone who covers this product</span>
        </label>
        {f.everyone ? null : (
          <label className={`${s.field} ${s.fieldFull}`}>
            <span className={s.label}>Assignee</span>
            <select className={s.select} value={f.assigneeId} disabled={sending || people.loading} onChange={(e) => set({ assigneeId: e.target.value })}>
              <option value="">{people.loading ? "Loading…" : "Choose a person"}</option>
              {(people.data || []).map((p) => <option key={p.userId} value={p.userId}>{p.name}{p.away ? " (away)" : ""}</option>)}
            </select>
            {people.error ? <span className={s.fieldError}>{people.error}</span> : null}
            {people.data && !people.data.length ? <span className={s.fieldError}>Nobody in your team can be picked{f.product ? " for this product" : ""}.</span> : null}
          </label>
        )}
        {linkTypes.length ? (
          <label className={s.field}>
            <span className={s.label}>Link to (optional)</span>
            <select className={s.select} value={f.linkType} disabled={sending} onChange={(e) => set({ linkType: e.target.value, linkId: "" })}>
              <option value="">No link</option>
              {linkTypes.map((t) => <option key={t} value={t}>{LINKS[t].label}</option>)}
            </select>
          </label>
        ) : null}
        {f.linkType ? <LinkPicker key={f.linkType} type={f.linkType} value={f.linkId} disabled={sending} onChange={(linkId) => set({ linkId })} /> : null}
      </div>
    </DialogShell>
  );
}
