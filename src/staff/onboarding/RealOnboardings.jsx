"use client";
// Onboarding lists on the real API. mode: "open" | "done" (own) | "all" | "delayed" (manager).
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import { ErrorBox, Head, PAGE_SIZE, Pager, Skel, Tabs, fmt, productLabel, useLoad } from "../shared/apiUi";
import { listAll, listDelayed, listMine } from "./onboardingApi";
import OnboardingPanel from "./OnboardingPanel";
import HeldLogins from "./HeldLogins";
import s from "../leads/leads.module.css";

export default function RealOnboardings({ mode, title, text }) {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState("open");
  const [openId, setOpenId] = useState(null);
  const [version, setVersion] = useState(0);
  const { data, loading, error, reload } = useLoad(() => {
    if (mode === "all") return listAll(status, page, PAGE_SIZE);
    if (mode === "delayed") return listDelayed(page, PAGE_SIZE);
    return listMine(mode, page, PAGE_SIZE);
  }, [mode, status, page]);
  const rows = data || [];
  const manager = mode === "all" || mode === "delayed";

  const columns = [
    { key: "company", label: "Company", primary: true, render: (r) => <button type="button" className={s.companyLink} onClick={(e) => { e.stopPropagation(); setOpenId(r.id); }}>{r.company}</button> },
    { key: "interest", label: "Product", render: (r) => productLabel(r.interest) },
    ...(manager ? [{ key: "agent", label: "Agent", render: (r) => r.agentName || <Badge tone="warning">Unassigned</Badge> }] : []),
    { key: "steps", label: "Checklist", render: (r) => `${r.stepsDone} of ${r.stepsTotal}` },
    { key: "due", label: "Due", render: (r) => (r.delayed ? <Badge tone="danger">{fmt(r.dueAt)}</Badge> : fmt(r.dueAt)) },
  ];

  return (
    <div className={s.page}>
      <Head title={title} text={text} />
      {mode === "all" ? <Tabs tabs={[["open", "Open"], ["done", "Done"]]} value={status} onChange={(v) => { setStatus(v); setPage(0); }} /> : null}
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <ResponsiveTable rowKey="id" rows={rows} columns={columns} onRowClick={(r) => setOpenId(r.id)} empty="No customers here." />
      )}
      <Pager page={page} count={rows.length} onPage={setPage} />
      {mode === "all" ? <HeldLogins version={version} /> : null}
      {openId ? <OnboardingPanel id={openId} onClose={() => setOpenId(null)} onChanged={() => { reload(); setVersion((v) => v + 1); }} /> : null}
    </div>
  );
}
