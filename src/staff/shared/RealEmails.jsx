"use client";
// "Emails" on the real API (Step 11a): GET /emails, mail sent to leads. Sales roles only.
// Onboarding and service have no email list in the backend yet, so they get a plain notice (never the sample page).
import { useState } from "react";
import Link from "next/link";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import Pill from "./Pill";
import { useStaff } from "../StaffContext";
import { Head, LoadError, PagedPager, Skel, Tabs, fmt, useLoad } from "./apiUi";
import { asPaged, listSalesEmails } from "../sales/salesViewApi";
import { emailStatusLabel, emailStatusTone, templateCodeLabel } from "../work/workConstants";
import s from "../leads/leads.module.css";

const TABS = [["", "All"], ["SENT", "Sent"], ["FAILED", "Failed"], ["DRY_RUN", "Test only"]];
export const canSeeSalesEmails = (ctx) =>
  ctx.isSuperAdmin || (ctx.roleCodes || []).some((r) => r === "SALES_EXECUTIVE" || r === "SALES_MANAGER");

function List() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const { data, loading, error, status: code, reload } = useLoad(() => listSalesEmails({ status, page, size: 20 }), [status, page]);
  const paged = data ? asPaged(data) : null;
  return (
    <div className={s.page}>
      <Head title="Emails" text="Emails sent to your leads." />
      <Tabs tabs={TABS} value={status} onChange={(v) => { setStatus(v); setPage(0); }} />
      {error ? <LoadError error={error} status={code} onRetry={reload} offText="Email is switched off, so there is nothing to show here." />
        : loading && !data ? <Skel /> : (
          <ResponsiveTable rowKey="id" rows={paged.content} empty="No emails yet." columns={[
            { key: "company", label: "Company", primary: true, render: (r) => <Link href={`/staff/leads/${encodeURIComponent(r.leadId)}`} className={s.companyLink}>{r.company}</Link> },
            { key: "to", label: "To", render: (r) => r.contactName || r.contactEmail || "-" },
            { key: "subject", label: "Subject", render: (r) => r.subject || "-" },
            { key: "tpl", label: "Template", render: (r) => (r.templateCode ? templateCodeLabel(r.templateCode) : "-") },
            { key: "status", label: "Status", render: (r) => <Pill tone={emailStatusTone(r.status)}>{emailStatusLabel(r.status)}</Pill> },
            { key: "by", label: "Sent by", render: (r) => r.sentByName || "-" },
            { key: "at", label: "Time", render: (r) => fmt(r.sentAt) },
          ]} />
        )}
      {paged ? <PagedPager data={paged} onPage={setPage} /> : null}
    </div>
  );
}

export default function RealEmails() {
  const staff = useStaff();
  if (!canSeeSalesEmails(staff)) {
    return (
      <div className={s.page}>
        <Head title="Emails" text="Emails sent to and from customers." />
        <div className={s.emptyBox} role="status"><p className={s.emptyTitle}>The email list is not available for this team yet.</p></div>
      </div>
    );
  }
  return <List />;
}
