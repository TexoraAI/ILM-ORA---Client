"use client";
// Service dashboard on the real API (Step 11a): GET /dashboard/service. No amounts. 404: service issues are off.
import Link from "next/link";
import { AlarmClock, CircleCheck, LifeBuoy, TriangleAlert, UserPlus } from "lucide-react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Panel, StatCard } from "@/design-system";
import { Head, LoadError, fmt, productLabel, useLoad } from "../shared/apiUi";
import Pill from "../shared/Pill";
import { getServiceDashboard } from "../sales/salesViewApi";
import s from "../leads/leads.module.css";

const PRIORITY = { URGENT: "red", HIGH: "orange", MEDIUM: "amber", LOW: "gray" };
const word = (c) => { const t = String(c || "").toLowerCase().replace(/_/g, " "); return t ? t.charAt(0).toUpperCase() + t.slice(1) : "-"; };

export default function RealServiceDashboard() {
  const { data, loading, error, status, reload } = useLoad(getServiceDashboard, []);
  const kpi = (label, numericValue, icon, colorKey = "blue") => ({ label, numericValue, icon, colorKey });
  const stats = [
    kpi("Open issues", data?.open ?? 0, LifeBuoy), kpi("Late", data?.late ?? 0, AlarmClock), kpi("Urgent", data?.urgent ?? 0, TriangleAlert),
    kpi("Unassigned", data?.unassigned ?? 0, UserPlus), kpi("Resolved in the last 7 days", data?.resolvedLast7Days ?? 0, CircleCheck),
  ];
  return (
    <div className={s.page}>
      <Head title="Dashboard" text="Service numbers at a glance." />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Service issues are switched off, so there is nothing to show here." /> : (
        <>
          <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} stat={stat} index={i} loading={loading && !data} />)}</div>
          <Panel title="Late issues">
            <ResponsiveTable rowKey="issueId" rows={(data && data.lateItems) || []} empty="Nothing is late." columns={[
              { key: "company", label: "Company", primary: true, render: (r) => r.company },
              { key: "product", label: "Product", render: (r) => productLabel(r.product) },
              { key: "priority", label: "Priority", render: (r) => <Pill tone={PRIORITY[r.priority] || "gray"}>{word(r.priority)}</Pill> },
              { key: "agent", label: "Agent", render: (r) => r.agentName || <Pill tone="amber">No agent</Pill> },
              { key: "due", label: "Due", render: (r) => fmt(r.dueAt) },
            ]} />
            <p className={s.subtitle}><Link href="/staff/service/issues" className={s.companyLink}>See all issues</Link></p>
          </Panel>
          <Panel title="Work by agent">
            <ResponsiveTable rowKey="agentId" rows={(data && data.byAgent) || []} empty="No open work right now" columns={[
              { key: "name", label: "Agent", primary: true, render: (r) => r.agentName },
              { key: "open", label: "Open", numeric: true, render: (r) => r.open },
              { key: "late", label: "Late", numeric: true, render: (r) => r.late },
            ]} />
          </Panel>
        </>
      )}
    </div>
  );
}
