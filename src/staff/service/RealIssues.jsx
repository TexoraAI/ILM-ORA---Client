"use client";
// Issues on the real API. mode "mine" (agent) or "all" (manager). ?tab=late and ?unassigned=1 come from alerts.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import { ErrorBox, Head, PAGE_SIZE, Pager, Skel, Tabs, fmt, productLabel, teamByRole, useLoad } from "../shared/apiUi";
import { listAll, listLate, listMine } from "./issuesApi";
import IssuePanel from "./IssuePanel";
import s from "../leads/leads.module.css";

const query = () => new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
const PRIORITY_TONE = { URGENT: "danger", HIGH: "warning" };

export default function RealIssues({ mode, title, text }) {
  const all = mode === "all";
  const [tab, setTab] = useState(() => (query().get("tab") === "late" ? "late" : "open"));
  const [who, setWho] = useState(() => (query().get("unassigned") === "1" ? "none" : "")); // "", "none" or an agent id
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState(null);
  const agents = useLoad(() => (all ? teamByRole("SERVICE_AGENT") : Promise.resolve([])), [all]);
  const { data, loading, error, reload } = useLoad(() => {
    if (tab === "late") return listLate(page, PAGE_SIZE);
    if (!all) return listMine(tab, page, PAGE_SIZE);
    return listAll({
      status: tab.toUpperCase(),
      unassigned: who === "none" ? true : undefined,
      agentId: who && who !== "none" ? who : undefined,
      page,
      size: PAGE_SIZE,
    });
  }, [all, tab, who, page]);
  const rows = data || [];

  const columns = [
    { key: "company", label: "Company", primary: true, render: (r) => <button type="button" className={s.companyLink} onClick={(e) => { e.stopPropagation(); setOpenId(r.id); }}>{r.organizationName}</button> },
    { key: "summary", label: "Issue" },
    { key: "product", label: "Product", render: (r) => productLabel(r.product) },
    { key: "priority", label: "Priority", render: (r) => <Badge tone={PRIORITY_TONE[r.priority]}>{r.priority.toLowerCase()}</Badge> },
    ...(all ? [{ key: "agent", label: "Agent", render: (r) => r.agentName || <Badge tone="warning">Unassigned</Badge> }] : []),
    tab === "resolved"
      ? { key: "resolved", label: "Resolved", render: (r) => fmt(r.resolvedAt) }
      : { key: "due", label: "Due", render: (r) => (r.late ? <Badge tone="danger">Late: {fmt(r.dueAt)}</Badge> : fmt(r.dueAt)) },
  ];

  return (
    <div className={s.page}>
      <Head title={title} text={text} />
      <Tabs tabs={[["open", "Open"], ["late", "Late"], ["resolved", "Resolved"]]} value={tab} onChange={(v) => { setTab(v); setPage(0); }} />
      {all && tab !== "late" ? (
        <div className={s.filters}>
          <select className={s.select} aria-label="Filter by agent" value={who} onChange={(e) => { setWho(e.target.value); setPage(0); }}>
            <option value="">All agents</option>
            <option value="none">Unassigned</option>
            {(agents.data || []).map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
          </select>
        </div>
      ) : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <ResponsiveTable rowKey="id" rows={rows} columns={columns} onRowClick={(r) => setOpenId(r.id)} empty="No issues here." />
      )}
      <Pager page={page} count={rows.length} onPage={setPage} />
      {openId ? <IssuePanel id={openId} onClose={() => setOpenId(null)} onChanged={reload} /> : null}
    </div>
  );
}
