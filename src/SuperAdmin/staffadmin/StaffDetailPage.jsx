"use client";
// Super admin: one staff member. View only.
import { useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import s from "@/staff/leads/leads.module.css";
import { useLoad, ErrorBox, Skel, Head, Tabs, fmt, productLabel } from "@/staff/shared/apiUi";
import { STAFF_MOCK } from "@/staff/data/mockFlag";
import { getStaffDetail, getStaffWork, getStaffWorkList } from "./staffDetailApi";
import { LISTS, words } from "./staffWorkColumns";

const GROUPS = { SALES: "Sales", DEMO: "Demo", ONBOARDING: "Onboarding", SERVICE: "Service", MANAGER: "Manager", TRAINER_REVIEWER: "Trainer review" };
const BREAKDOWN = { stepsTicked: "steps ticked" };

function Table({ columns, rows }) {
  return (
    <div className={s.tableWrap} style={{ overflowX: "auto" }}>
      <table className={s.table}>
        <thead><tr>{columns.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{columns.map(([h, cell]) => <td key={h} data-label={h}>{cell(r)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function WorkList({ staffId, list }) {
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useLoad(() => getStaffWorkList(staffId, list, page), [staffId, list, page]);
  if (loading) return <Skel />;
  if (error) return <ErrorBox message={`This list did not load. ${error}`} onRetry={reload} />;
  const rows = data?.content || [];
  const pages = data?.totalPages || 0;
  return (
    <>
      {rows.length ? <Table columns={LISTS[list].columns} rows={rows} /> : <p className={s.emptyBox}>Nothing to show here yet.</p>}
      {pages > 1 || page > 0 ? (
        <div className={s.pager}>
          <button type="button" className={s.btnGhost} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
          <span className={s.pagerText}>Page {page + 1} of {Math.max(pages, 1)} ({data.totalElements} in total)</span>
          <button type="button" className={s.btnGhost} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      ) : null}
    </>
  );
}

function Work({ staffId }) {
  const { data, loading, error, reload } = useLoad(() => getStaffWork(staffId), [staffId]);
  const [picked, setPicked] = useState("");
  if (loading) return <Skel />;
  if (error) return <ErrorBox message={`The work did not load. ${error}`} onRetry={reload} />;
  const groups = (data?.groups || []).map((g) => ({ ...g, counts: (g.counts || []).filter((c) => LISTS[c.list]) }));
  const all = groups.flatMap((g) => g.counts.map((c) => c.list));
  if (!all.length) return <p className={s.emptyBox}>No work was found for this person.</p>;
  const current = all.includes(picked) ? picked : all[0];
  return (
    <>
      {groups.map((g) => (
        <section key={g.key}>
          <h2 className={s.subtitle}><strong>{GROUPS[g.key] || words(g.key)}</strong>{g.heldRoles?.length ? "" : " (role no longer held)"}</h2>
          <Tabs value={current} onChange={setPicked} tabs={g.counts.map((c) => {
            const extra = Object.entries(c.breakdown || {}).map(([k, v]) => `${v} ${BREAKDOWN[k] || k}`).join(", ");
            return [c.list, `${LISTS[c.list].label}: ${c.total}${extra ? ` (${extra})` : ""}`];
          })} />
        </section>
      ))}
      <h2 className={s.subtitle}><strong>{LISTS[current].label}</strong>, newest first</h2>
      <WorkList key={current} staffId={staffId} list={current} />
    </>
  );
}

function Profile({ staffId }) {
  const { data: d, loading, error, status, reload } = useLoad(() => getStaffDetail(staffId), [staffId]);
  if (loading) return <Skel />;
  if (status === 404) return <p className={s.emptyBox}>This staff member was not found.</p>;
  if (error) return <ErrorBox message={`This person did not load. ${error}`} onRetry={reload} />;
  if (!d) return null;
  const t = d.workingTime;
  const w = d.workload || {};
  const state = [
    d.away && `Away${d.awayReason ? `: ${d.awayReason}` : ""}`,
    d.blocked && "Blocked",
    d.removed && `Removed${d.removedAt ? ` on ${fmt(d.removedAt)}` : ""}${d.removedByName ? ` by ${d.removedByName}` : ""}`,
  ].filter(Boolean).join(" · ");
  const facts = [
    ["Status", state || "Active"],
    ["Email", d.email],
    ["Added", `${fmt(d.createdAt)}${d.createdByName ? ` by ${d.createdByName}` : ""}`],
    ["Roles", (d.roles || []).map((r) => r.name || r.code).join(", ") || "No roles"],
    ["Products", (d.products || []).map(productLabel).join(", ") || "None"],
    ["Working time", t ? `${(t.days || []).map(words).join(", ")}, ${t.start} to ${t.end} (${t.timezone})${t.companyWide ? ", company setting" : ""}` : "Not set"],
    ["Workload", `${w.openWork ?? 0} of ${w.effectiveMaxWorkload ?? "-"}${w.maxWorkload == null ? " (default limit)" : ""}`],
    ["Open now", `Leads ${w.openLeads ?? 0}, tasks ${w.openTasks ?? 0}, onboardings ${w.openOnboardings ?? 0}, issues ${w.openIssues ?? 0}`],
    ["Also", `Scheduled demos ${w.scheduledDemos ?? 0}, open manager tasks ${w.openManagerTasks ?? 0}`],
  ];
  return (
    <>
      <Head title={d.name || d.email} text="View only." />
      <Table columns={[["Detail", (r) => r[0]], ["Value", (r) => r[1]]]} rows={facts} />
      <Work staffId={staffId} />
    </>
  );
}

export default function StaffDetailPage() {
  const { staffId } = useParams();
  const fromTeam = useSearchParams()?.get("from") === "sales-team";
  return (
    <div className={s.page} style={{ padding: 16 }}>
      <Link className={s.backLink} href={fromTeam ? "/staff/sales/sales-team" : "/superadmin/staff"}>
        {fromTeam ? "Back to Sales team" : "Back to Staff"}
      </Link>
      {STAFF_MOCK ? <p className={s.emptyBox}>This page is not available in sample mode.</p> : <Profile key={staffId} staffId={staffId} />}
    </div>
  );
}
