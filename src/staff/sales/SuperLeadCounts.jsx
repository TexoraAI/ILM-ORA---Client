"use client";
// Super admin dashboard: Unassigned and New today, each opening the filtered Leads page.
import Link from "next/link";
import s from "../leads/leads.module.css";
import { useLoad, ErrorBox, Skel } from "../shared/apiUi";
import { getSummary } from "../all-leads/common";

export default function SuperLeadCounts() {
  const { data, loading, error, reload } = useLoad(getSummary, []);
  if (loading) return <Skel />;
  if (error) return <ErrorBox message={`The lead counts did not load. ${error}`} onRetry={reload} />;
  return (
    <div className={s.tabs}>
      <Link className={s.tab} href="/staff/sales/all-leads?unassigned=true">Unassigned leads: {data?.unassignedCount ?? "not available"}</Link>
      <Link className={s.tab} href="/staff/sales/all-leads?newToday=true">New today: {data?.newTodayCount ?? "not available"}</Link>
    </div>
  );
}
