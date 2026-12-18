"use client";
// Staff Trash: only lost and disqualified (closed) leads, from GET /auth/sales/leads?stage=. No courses or modules.
// In sample mode the page already shows the sample lost leads list, so nothing is added here.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { STAFF_MOCK } from "../data/mockFlag";
import { Head, LoadError, PagedPager, Skel, Tabs, productLabel, useLoad } from "../shared/apiUi";
import { listLeads } from "../leads/leadsApi";
import { lossReasonLabel } from "../leads/leadConstants";
import s from "../leads/leads.module.css";

const TABS = [["LOST", "Lost"], ["DISQUALIFIED", "Disqualified"]];

function ClosedLeads() {
  const [stage, setStage] = useState("LOST");
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => listLeads({ stage, page, size: 20 }), [stage, page]);

  const columns = [
    { key: "companyName", label: "Company", primary: true, render: (r) => <Link href={`/staff/leads/${encodeURIComponent(r.id)}`} className={s.companyLink}>{r.companyName || "Untitled lead"}</Link> },
    { key: "interest", label: "Interest", render: (r) => productLabel(r.interest) },
    { key: "lossReason", label: "Reason", render: (r) => (r.lossReason ? lossReasonLabel(r.lossReason) : "-") },
    { key: "ownerName", label: "Last owner", render: (r) => r.ownerName || "Unassigned" },
  ];

  return (
    <div className={s.page}>
      <Head title="Trash" text="Lost and disqualified leads. Open a lead to see it or move it back." />
      <Tabs tabs={TABS} value={stage} onChange={(v) => { setStage(v); setPage(0); }} />
      {error ? <LoadError error={error} status={status} onRetry={reload} /> : loading ? <Skel /> : (
        <ResponsiveTable rowKey="id" rows={data?.content || []} columns={columns} empty="No leads here." />
      )}
      <PagedPager data={data} onPage={setPage} />
    </div>
  );
}

export default function StaffTrash() {
  return STAFF_MOCK ? null : <ClosedLeads />;
}
