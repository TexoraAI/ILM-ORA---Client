"use client";
// Customers handed over to service (Step 10d). 404 means onboarding is switched off.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Badge } from "@/design-system";
import { Head, LoadError, PAGE_SIZE, Pager, Skel, fmt, productLabel, useLoad } from "../shared/apiUi";
import { formatDateOnly } from "../deal/quoteConstants";
import { listHandedOver } from "./onboardingApi";
import s from "../leads/leads.module.css";

export default function RealHandedOver() {
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => listHandedOver(page, PAGE_SIZE), [page]);
  const rows = data || [];

  const columns = [
    { key: "company", label: "Company", primary: true },
    { key: "product", label: "Product", render: (r) => productLabel(r.product) },
    { key: "agent", label: "Onboarding agent", render: (r) => r.agentName || "-" },
    { key: "service", label: "Service", render: (r) => (r.serviceAgents && r.serviceAgents.length ? r.serviceAgents.join(", ") : <Badge tone="warning">No agent</Badge>) },
    { key: "handedOverAt", label: "Handed over", render: (r) => fmt(r.handedOverAt) },
    { key: "termEndsOn", label: "Term ends", render: (r) => formatDateOnly(r.termEndsOn) },
  ];

  return (
    <div className={s.page}>
      <Head title="Handed over" text="Customers passed to the service team, latest first." />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Onboarding is switched off, so there is nothing to show here." />
        : loading && !data ? <Skel />
          : <ResponsiveTable rowKey="onboardingId" rows={rows} columns={columns} empty="Nothing handed over yet" />}
      <Pager page={page} count={rows.length} onPage={setPage} />
    </div>
  );
}
