"use client";
// Executive dashboard on the real API (Step 11a): GET /dashboard/me. Numbers are links to the real screens.
import Link from "next/link";
import { AlarmClock, Bell, CalendarClock, ListChecks, UserPlus, Users } from "lucide-react";
import { Panel, StatCard } from "@/design-system";
import { Head, LoadError, useLoad } from "../shared/apiUi";
import { stageLabel } from "../leads/leadConstants";
import { getMyDashboard } from "./salesViewApi";
import s from "../leads/leads.module.css";

const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : 0);

export default function RealSalesDashboard() {
  const { data, loading, error, status, reload } = useLoad(getMyDashboard, []);
  const stages = Object.entries((data && data.openLeadsByStage) || {});
  const open = stages.reduce((a, [, c]) => a + n(c), 0);
  const kpi = (label, numericValue, icon, colorKey = "blue") => ({ label, numericValue, icon, colorKey });
  const stats = [
    kpi("Open leads", open, Users),
    kpi("New, not worked", n(data?.newUnworked), UserPlus),
    kpi("Overdue leads", n(data?.overdueLeads), AlarmClock),
    kpi("Follow-ups due today", n(data?.followUpsDueToday), CalendarClock),
    kpi("My open tasks", n(data?.myOpenTasks), ListChecks),
    kpi("My overdue tasks", n(data?.myOverdueTasks), AlarmClock),
    kpi("Unread alerts", n(data?.unreadAlerts), Bell),
  ];
  return (
    <div className={s.page}>
      <Head title="Dashboard" text="Your numbers today." />
      {error ? <LoadError error={error} status={status} onRetry={reload} /> : (
        <>
          <div className="stat-grid">{stats.map((stat, i) => <StatCard key={stat.label} stat={stat} index={i} loading={loading && !data} />)}</div>
          <Panel title="My open leads by stage: click a stage to open its list">
            {data && !stages.length ? <p className={s.subtitle}>You have no open leads.</p> : (
              <div className={s.tabs}>
                {stages.map(([code, count]) => (
                  <Link key={code} href={`/staff/leads?stage=${encodeURIComponent(code)}`} className={s.tab}>{stageLabel(code)}: {n(count)}</Link>
                ))}
              </div>
            )}
          </Panel>
          <p className={s.subtitle}>
            <Link href="/staff/sales/today" className={s.companyLink}>Today</Link>{" · "}
            <Link href="/staff/tasks" className={s.companyLink}>My tasks</Link>{" · "}
            <Link href="/staff/alerts" className={s.companyLink}>Alerts</Link>
          </p>
        </>
      )}
    </div>
  );
}
