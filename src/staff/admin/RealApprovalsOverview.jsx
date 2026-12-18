"use client";
// Discount approvals on the real API (Step 11b): GET /auth/sales/approvals/overview.
// Limits in the header, quotes above the manager limit waiting for the super admin, and recent decisions.
// 404: discount approval is switched off. Amounts are in paise.
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "../shared/Pill";
import { Head, LoadError, PagedPager, Skel, rupeesFromPaise, useLoad } from "../shared/apiUi";
import { getApprovalsOverview } from "./adminViewApi";
import { asPaged } from "../sales/salesViewApi";
import { formatWhenIst, planLabel } from "../deal/quoteConstants";
import s from "../leads/leads.module.css";

const LEVELS = { EXECUTIVE: "Executive", MANAGER: "Sales manager", SUPER_ADMIN: "Super admin" };
const pct = (v) => (v === null || v === undefined ? "-" : `${v}%`);
const level = (v) => (v ? <Pill tone="blue">{LEVELS[v] || v}</Pill> : <Pill tone="red">Above super admin limit</Pill>);
const lead = (r) => <Link href={`/staff/leads/${encodeURIComponent(r.leadId)}`} className={s.companyLink}>{r.company}</Link>;

export default function RealApprovalsOverview() {
  const [page, setPage] = useState(0);
  const { data, loading, error, status, reload } = useLoad(() => getApprovalsOverview({ page, size: 20, decisions: 20 }), [page]);
  const pending = data ? asPaged(data.pending) : null;
  const limits = data?.limits;
  return (
    <div className={s.page}>
      <Head title="Discount approvals" text="Discounts above the sales manager limit wait here for the super admin. The decision is made on the lead, from each row." />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Discount approval is switched off, so there is nothing to approve." />
        : loading && !data ? <Skel /> : (
          <>
            {limits ? (
              <p className={s.subtitle}>
                Limits: Executive up to <strong>{limits.executiveMax}%</strong>, Sales manager up to <strong>{limits.managerMax}%</strong>, Super admin up to <strong>{limits.superAdminMax}%</strong>.
              </p>
            ) : null}
            <h2>Waiting for you ({pending.totalElements})</h2>
            <ResponsiveTable rowKey="quoteId" rows={pending.content} empty="Nothing is waiting for approval." columns={[
              { key: "company", label: "Company", primary: true, render: lead },
              { key: "quote", label: "Quote", render: (r) => r.quoteNumber || "-" },
              { key: "plan", label: "Plan", render: (r) => `${planLabel(r.planCode)}${r.seats ? `, ${r.seats} seats` : ""}` },
              { key: "list", label: "List price", numeric: true, render: (r) => rupeesFromPaise(r.listPricePaise) },
              { key: "disc", label: "Discount", numeric: true, render: (r) => pct(r.discountPercent) },
              { key: "final", label: "Final amount", numeric: true, render: (r) => rupeesFromPaise(r.finalAmountPaise) },
              { key: "owner", label: "Owner", render: (r) => r.ownerName || "-" },
              { key: "level", label: "Needs", render: (r) => level(r.requiredLevel) },
              { key: "since", label: "Waiting since", render: (r) => formatWhenIst(r.waitingSince) },
            ]} />
            <PagedPager data={pending} onPage={setPage} />
            <h2 style={{ marginTop: 24 }}>Recent decisions</h2>
            <ResponsiveTable rowKey="quoteId" rows={data.recentDecisions || []} empty="No decisions yet." columns={[
              { key: "company", label: "Company", primary: true, render: lead },
              { key: "quote", label: "Quote", render: (r) => r.quoteNumber || "-" },
              { key: "decision", label: "Decision", render: (r) => <Pill tone={r.decision === "APPROVED" ? "green" : "red"}>{r.decision === "APPROVED" ? "Approved" : "Rejected"}</Pill> },
              { key: "disc", label: "Discount", numeric: true, render: (r) => pct(r.discountPercent) },
              { key: "final", label: "Final amount", numeric: true, render: (r) => rupeesFromPaise(r.finalAmountPaise) },
              { key: "level", label: "Needed", render: (r) => level(r.requiredLevel) },
              { key: "by", label: "Decided by", render: (r) => r.approverName || "-" },
              { key: "at", label: "Decided at", render: (r) => formatWhenIst(r.decidedAt) },
            ]} />
          </>
        )}
    </div>
  );
}
