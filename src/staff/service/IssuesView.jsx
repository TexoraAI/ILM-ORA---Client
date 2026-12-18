"use client";
// The issues table used by "My issues" (agent) and "Issues" (manager).
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { PI, SETTINGS, issueHours, listLeads, passSixHours, resolveIssue, slaLate } from "../data/staffApi";
import { STAFF_MOCK } from "../data/mockFlag";
import { useActor, useData } from "../shared/actor";
import LeadDrawer from "../shared/LeadDrawer";
import s from "../leads/leads.module.css";

const SIZE = 25;
const limitOf = (x) => SETTINGS.slaHours[x.pri || "Normal"];
// A solved issue counts up to resolvedAt. Issues solved before resolvedAt was stored have no end time, so they show "-".
const openFor = (x) => (x.done && x.openedAt && !x.resolvedAt ? "-" : `${Math.floor(issueHours(x))}h`);
const statusOf = (x) => (x.done ? "Solved" : slaLate(x) ? "LATE" : "Within limit");

export default function IssuesView({ title }) {
  const actor = useActor();
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState(null);
  const [message, setMessage] = useState("");
  const { data, loading, error } = useData(() => listLeads(actor), [actor.team, actor.name]);

  const rows = (data || [])
    .flatMap((lead) => lead.issues.map((x, i) => ({ id: `${lead.id}-${i}`, lead, x, i })))
    .sort((a, b) => slaLate(b.x) - slaLate(a.x) || issueHours(b.x) - issueHours(a.x));
  const pages = Math.max(1, Math.ceil(rows.length / SIZE));
  const at = Math.min(page, pages - 1);
  const show = (r) => setOpenId(r.lead.id);

  const resolve = async (e, r) => {
    e.stopPropagation();
    const result = await resolveIssue(actor, r.lead.id, r.i);
    setMessage(result.ok ? `Resolved: ${r.x.t} for ${r.lead.co}.` : result.message);
  };

  const columns = [
    { key: "company", label: "Company", primary: true, render: (r) => <button type="button" className={s.companyLink} onClick={(e) => { e.stopPropagation(); show(r); }}>{r.lead.co}</button> },
    { key: "issue", label: "Issue", render: (r) => r.x.t },
    { key: "priority", label: "Priority", render: (r) => r.x.pri || "Normal" },
    { key: "source", label: "Source", render: (r) => r.x.src || "Form" },
    { key: "open", label: "Open for", render: (r) => openFor(r.x) },
    { key: "limit", label: "Limit", render: (r) => `${limitOf(r.x)}h` },
    { key: "status", label: "Status", render: (r) => statusOf(r.x) },
    { key: "resolve", label: "Resolve", render: (r) => (r.x.done ? null : <button type="button" className={s.btnGhost} onClick={(e) => resolve(e, r)}>Resolve</button>) },
  ];

  return (
    <LeadDrawer leadId={openId} onClose={() => setOpenId(null)}>
      <div className={s.page}>
        <header className={s.header}><div className={s.headerText}>
          <h1 className={s.title}>{title}</h1>
          <p className={s.subtitle}>{PI[title]}</p>
        </div></header>
        {STAFF_MOCK && <div className={s.filters}>
          <button type="button" className={s.btnGhost} onClick={async () => setMessage((await passSixHours()).message)}>Simulate 6 hours passing</button>
        </div>}
        {message ? <p className={s.notice} role="status">{message}</p> : null}
        {error ? <p className={s.errorBox} role="alert">{error}</p>
          : loading ? <div className={s.skelWrap} aria-busy="true"><div className={s.skelLine} /><div className={s.skelLine} /></div>
            : <ResponsiveTable columns={columns} rows={rows.slice(at * SIZE, (at + 1) * SIZE)} onRowClick={show} empty="No issues." />}
        <div className={s.pager}>
          <button type="button" className={s.btnGhost} disabled={!at} onClick={() => setPage(at - 1)}>Previous</button>
          <span className={s.pagerText}>Page {at + 1} of {pages}, {rows.length} records</span>
          <button type="button" className={s.btnGhost} disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
        </div>
      </div>
    </LeadDrawer>
  );
}
