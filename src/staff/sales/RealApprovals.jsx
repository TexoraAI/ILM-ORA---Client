"use client";
// "Approvals" on the real API (Step 11a): GET /approvals. Discounts waiting for a decision.
// 404: the discount approval switch is off. 403: this role has no approvals (executives).
// The decision itself is made on the lead (the existing quote screens); this page lists what is waiting.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "../shared/Pill";
import { Head, LoadError, PagedPager, Skel, rupeesFromPaise, useLoad } from "../shared/apiUi";
import { asPaged, listApprovals } from "./salesViewApi";
import { formatWhenIst, planLabel } from "../deal/quoteConstants";
import s from "../leads/leads.module.css";

const LEVELS = { EXECUTIVE: "Executive", MANAGER: "Sales manager", SUPER_ADMIN: "Super admin" };

export default function RealApprovals({ title = "Approvals", text = "Quotes with a discount that wait for your decision." }) {
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => listApprovals(page, 20), [page]);
  const paged = data ? asPaged(data) : null;
  return (
    <div className={s.page}>
      <Head title={title} text={text} />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Discount approval is switched off, so there is nothing to approve." />
        : loading && !data ? <Skel /> : (
          <ResponsiveTable rowKey="quoteId" rows={paged.content} empty="Nothing is waiting for approval." columns={[
            { key: "company", label: "Company", primary: true, render: (r) => <Link href={`/staff/leads/${encodeURIComponent(r.leadId)}`} className={s.companyLink}>{r.company}</Link> },
            { key: "quote", label: "Quote", render: (r) => r.quoteNumber || "-" },
            { key: "plan", label: "Plan", render: (r) => `${planLabel(r.planCode)}${r.seats ? `, ${r.seats} seats` : ""}` },
            { key: "list", label: "List price", numeric: true, render: (r) => rupeesFromPaise(r.listPricePaise) },
            { key: "disc", label: "Discount", numeric: true, render: (r) => (r.discountPercent === null || r.discountPercent === undefined ? "-" : `${r.discountPercent}%`) },
            { key: "final", label: "Final amount", numeric: true, render: (r) => rupeesFromPaise(r.finalAmountPaise) },
            { key: "owner", label: "Owner", render: (r) => r.ownerName || "-" },
            { key: "level", label: "Needs", render: (r) => <Pill tone="blue">{LEVELS[r.requiredLevel] || r.requiredLevel || "-"}</Pill> },
            { key: "since", label: "Waiting since", render: (r) => formatWhenIst(r.waitingSince) },
          ]} />
        )}
      {paged ? <PagedPager data={paged} onPage={setPage} /> : null}
    </div>
  );
}
