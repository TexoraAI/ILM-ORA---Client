"use client";
// "Demos booked" on the real API (Step 10d): GET /demos/booked. Executives see their own leads, managers all.
// 404 means demo booking is switched off.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import { Head, LoadError, PAGE_SIZE, Pager, Skel, productLabel, useLoad } from "../shared/apiUi";
import { listBookedDemos, DEMO_STATUS_LABELS } from "../demo/demosApi";
import { formatWhenIst } from "../deal/quoteConstants";
import { stageLabel } from "../leads/leadConstants";
import { useStaff } from "@/staff/StaffContext";
import s from "../leads/leads.module.css";

const STATUS_TONES = { SCHEDULED: "info", DONE: "success", NO_SHOW: "warning" };
const MAX_PAGES = 25;

// "Cancelled" asks the server for cancelled demos. The rows are still filtered, for a server that ignores "status".
async function listCancelled() {
  const found = [];
  for (let n = 0; n < MAX_PAGES; n += 1) {
    const rows = (await listBookedDemos(n, PAGE_SIZE, "cancelled")) || [];
    found.push(...rows.filter((r) => r.status === "CANCELLED"));
    if (rows.length < PAGE_SIZE) break;
  }
  return found;
}

export default function RealDemosBooked() {
  const [page, setPage] = useState(0);
  const [only, setOnly] = useState("");
  const { isManager } = useStaff();
  const { data, loading, error, status, reload } = useLoad(() => (only ? listCancelled() : listBookedDemos(page, PAGE_SIZE)), [page, only]);
  const rows = data || [];

  const columns = [
    { key: "company", label: "Company", primary: true, render: (r) => <Link href={`/staff/leads/${encodeURIComponent(r.leadId)}`} className={s.companyLink}>{r.company}</Link> },
    { key: "interest", label: "Interest", render: (r) => productLabel(r.interest) },
    { key: "startsAt", label: "Demo", render: (r) => formatWhenIst(r.startsAt) },
    { key: "status", label: "Status", render: (r) => <Badge tone={STATUS_TONES[r.status] || "neutral"}>{DEMO_STATUS_LABELS[r.status] || r.status}</Badge> },
    { key: "person", label: "Demo person", render: (r) => r.demoUserName || <Badge tone="warning">No person</Badge> },
    { key: "stage", label: "Stage", render: (r) => stageLabel(r.leadStage) },
  ];

  return (
    <div className={s.page}>
      <Head title="Demos booked" text={isManager ? "Demos booked for all leads, latest first." : "Demos booked for your leads, latest first."} />
      <div className={s.filters}>
        <select className={s.select} aria-label="Status" value={only} onChange={(e) => { setOnly(e.target.value); setPage(0); }}>
          <option value="">All demos</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Demo booking is switched off, so there is nothing to show here." />
        : loading && !data ? <Skel />
          : <ResponsiveTable rowKey="id" rows={rows} columns={columns} empty={only ? "No cancelled demos." : "No demos booked."} />}
      {only ? null : <Pager page={page} count={rows.length} onPage={setPage} />}
    </div>
  );
}
