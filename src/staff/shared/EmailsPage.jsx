"use client";
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import * as api from "../data/staffApi";
import { useActor, useData } from "./actor";
import s from "../leads/leads.module.css";

export default function EmailsPage() {
  const actor = useActor();
  const [f, setF] = useState({});
  const [dir, setDir] = useState("");
  const [note, setNote] = useState("");
  const { data, loading, error } = useData(() => Promise.all([api.listEmails(actor), api.listLeads(actor)]), [actor.team, actor.name]);
  const { data: tpls } = useData(() => api.listTemplates(actor, f.lead), [actor.team, f.lead]);
  const [mails, leads] = data || [[], []];
  const bind = (k) => ({ value: f[k] || "", onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  const run = async (fn) => {
    if (!f.lead) return setNote("Choose a customer first.");
    const r = await fn(actor, f.lead, f);
    setNote(r.message);
    if (r.ok) setF({ lead: f.lead });
  };

  return (
    <div className={s.page}>
      <h1 className={s.title}>Emails</h1>
      <p className={s.subtitle}>{api.PI.Emails}</p>
      {error || note ? <p className={s.notice} role="status">{error || note}</p> : null}
      <div className={s.formGrid}>
        <select className={s.select} aria-label="Customer" {...bind("lead")}><option value="">Choose a customer</option>{leads.map((l) => <option key={l.id} value={l.id}>{l.co}</option>)}</select>
        <select className={s.select} aria-label="Template" value="" onChange={(e) => { const t = tpls.find((x) => x.name === e.target.value); if (t) setF({ ...f, subject: t.subject, body: t.body }); }}>
          <option value="">Template (optional)</option>{(tpls || []).map((t) => <option key={t.name}>{t.name}</option>)}
        </select>
        <input className={s.input} placeholder="Subject" aria-label="Subject" {...bind("subject")} />
        <textarea className={s.textarea} placeholder="Message" aria-label="Message" {...bind("body")} />
        <button type="button" className={s.btnPrimary} onClick={() => run(api.sendEmail)}>Send email</button>
        <button type="button" className={s.btnGhost} onClick={() => run(api.simulateReply)}>Simulate customer reply</button>
      </div>
      {f.lead ? <p className={s.muted}>Replies go to {api.replyAddress(f.lead)}.</p> : null}
      <select className={s.select} aria-label="Direction" value={dir} onChange={(e) => setDir(e.target.value)}>
        <option value="">All mail</option><option value="Sent">Sent</option><option value="Received">Received</option>
      </select>
      <ResponsiveTable rows={mails.filter((m) => !dir || m.dir === dir).slice(0, 40).map((m, i) => ({ ...m, id: i }))} empty={loading ? "Loading…" : "No emails yet."} columns={[
        { key: "dir", label: "Direction", primary: true },
        { key: "company", label: "Company" },
        { key: "subject", label: "Subject" },
        { key: "body", label: "Message" },
        { key: "status", label: "Status" },
        { key: "t", label: "Time", render: (m) => new Date(m.t).toLocaleString() },
      ]} />
    </div>
  );
}
