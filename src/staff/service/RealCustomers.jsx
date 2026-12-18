"use client";
// Service customers (GET /issues/customers): an agent sees their own, a manager sees all.
import { useState } from "react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { ErrorBox, Head, PAGE_SIZE, Pager, Skel, productLabel, useLoad } from "../shared/apiUi";
import { listCustomers } from "./issuesApi";
import s from "../leads/leads.module.css";

export default function RealCustomers({ title, text }) {
  const [page, setPage] = useState(0);
  const { data, loading, error, reload } = useLoad(() => listCustomers(page, PAGE_SIZE), [page]);
  const rows = (data || []).map((r) => ({ ...r, key: `${r.organizationId}-${r.product}` }));
  return (
    <div className={s.page}>
      <Head title={title} text={text} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : loading && !data ? <Skel /> : (
        <ResponsiveTable rowKey="key" rows={rows} empty="No customers yet." columns={[
          { key: "organizationName", label: "Company", primary: true },
          { key: "product", label: "Product", render: (r) => productLabel(r.product) },
          { key: "agentName", label: "Agent", render: (r) => r.agentName || "Unassigned" },
          { key: "openIssues", label: "Open issues", numeric: true },
        ]} />
      )}
      <Pager page={page} count={rows.length} onPage={setPage} />
    </div>
  );
}
