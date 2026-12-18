"use client";
// Renewals for the service manager on the real API (Step 10d).
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import { Head, LoadError, PAGE_SIZE, Pager, Skel, useLoad } from "../shared/apiUi";
import { formatDateOnly } from "../deal/quoteConstants";
import { listRenewals } from "./renewalsApi";
import s from "../leads/leads.module.css";

const daysText = (n) => (n < 0 ? `Ended ${-n} day${n === -1 ? "" : "s"} ago` : n === 0 ? "Ends today" : `Ends in ${n} day${n === 1 ? "" : "s"}`);

export default function RealRenewals() {
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => listRenewals(page, PAGE_SIZE), [page]);
  const rows = data || [];

  const columns = [
    { key: "company", label: "Company", primary: true },
    { key: "planEndsOn", label: "Plan ends", render: (r) => formatDateOnly(r.planEndsOn) },
    { key: "daysLeft", label: "Time left", render: (r) => <Badge tone={r.daysLeft <= 7 ? "danger" : "warning"}>{daysText(r.daysLeft)}</Badge> },
    { key: "agents", label: "Service", render: (r) => (r.serviceAgents && r.serviceAgents.length ? r.serviceAgents.join(", ") : <Badge tone="warning">No agent</Badge>) },
  ];

  return (
    <div className={s.page}>
      <Head title="Renewals" text="Customers whose plan ends soon, soonest first." />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Renewal reminders are switched off, so there is nothing to show here." />
        : loading && !data ? <Skel />
          : <ResponsiveTable rowKey="organizationId" rows={rows} columns={columns} empty="No plans are ending soon." />}
      <Pager page={page} count={rows.length} onPage={setPage} />
    </div>
  );
}
