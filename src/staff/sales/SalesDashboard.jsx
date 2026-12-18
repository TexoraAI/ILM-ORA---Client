"use client";
import { PI } from "../data/staffApi";
import DashboardView from "../shared/DashboardView";
import SalesShell from "./SalesShell";
import PageHead from "./PageHead";
import s from "../leads/leads.module.css";

export default function SalesDashboard() {
  return (
    <SalesShell job>
      <div className={s.page}>
        <PageHead title="Dashboard" description={PI.Dashboard} />
        <DashboardView />
      </div>
    </SalesShell>
  );
}
