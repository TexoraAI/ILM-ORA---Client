"use client";
// Onboarding dashboard on the real API (Step 11a): GET /dashboard/onboarding. No amounts. 404: onboarding is off.
import Link from "next/link";
import { AlarmClock, CircleCheck, Hourglass } from "lucide-react";
import ResponsiveTable from "@/design-system/responsive/ResponsiveTable";
import { Panel, StatCard } from "@/design-system";
import { Head, LoadError, fmt, productLabel, useLoad } from "../shared/apiUi";
import Pill from "../shared/Pill";
import { getOnboardingDashboard } from "../sales/salesViewApi";
import s from "../leads/leads.module.css";

export default function RealOnboardingDashboard() {
  const { data, loading, error, status, reload } = useLoad(getOnboardingDashboard, []);
  const kpi = (label, numericValue, icon, colorKey = "blue") => ({ label, numericValue, icon, colorKey });
  const stats = [kpi("Open onboardings", data?.open ?? 0, Hourglass), kpi("Late", data?.late ?? 0, AlarmClock), kpi("Done in the last 30 days", data?.doneLast30Days ?? 0, CircleCheck)];
  return (
    <div className={s.page}>
      <Head title="Dashboard" text="Onboarding numbers at a glance." />
      {error ? <LoadError error={error} status={status} onRetry={reload} offText="Onboarding is switched off, so there is nothing to show here." /> : (
        <>
          <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} stat={stat} index={i} loading={loading && !data} />)}</div>
          <Panel title="Late onboardings">
            <ResponsiveTable rowKey="onboardingId" rows={(data && data.lateItems) || []} empty="Nothing is late." columns={[
              { key: "company", label: "Company", primary: true, render: (r) => r.company },
              { key: "interest", label: "Interest", render: (r) => productLabel(r.interest) },
              { key: "agent", label: "Agent", render: (r) => r.agentName || <Pill tone="amber">No agent</Pill> },
              { key: "due", label: "Due", render: (r) => fmt(r.dueAt) },
            ]} />
            <p className={s.subtitle}><Link href="/staff/onboarding/delayed" className={s.companyLink}>See all delayed onboardings</Link></p>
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
