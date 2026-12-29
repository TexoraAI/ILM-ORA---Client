"use client";
// /staff/dashboard when the sample mode is off: managers get the team dashboard (GET /dashboard),
// everyone else the personal one (GET /dashboard/me). Sample mode keeps the old manager screen for the other teams.
import { Suspense } from "react";
import { useStaff } from "../StaffContext";
import { STAFF_MOCK } from "../data/mockFlag";
import DashboardPage from "../manager/DashboardPage";
import RealSalesDashboard from "./RealSalesDashboard";
import SuperLeadCounts from "./SuperLeadCounts";
import styles from "../manager/manager.module.css";

function Fallback() {
  return (
    <div className={styles.pageWait} aria-busy="true">
      <div className={styles.skelWrap} aria-hidden="true">
        <div className={styles.skelRow}><div className={styles.skelLine} style={{ width: "30%" }} /><div className={styles.skelLine} style={{ width: "20%" }} /></div>
      </div>
    </div>
  );
}

export default function LiveDashboard() {
  const { isManager, isSuperAdmin } = useStaff();
  if (!STAFF_MOCK && isSuperAdmin) {
    return (
      <>
        <SuperLeadCounts />
        {isManager ? <Suspense fallback={<Fallback />}><DashboardPage /></Suspense> : <RealSalesDashboard />}
      </>
    );
  }
  if (STAFF_MOCK || isManager) return <Suspense fallback={<Fallback />}><DashboardPage /></Suspense>;
  return <RealSalesDashboard />;
}
