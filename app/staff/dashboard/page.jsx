// Staff dashboard route. Server component: it only sets the route config and wraps the client screen.
// Sample mode: unchanged. Otherwise LiveDashboard: managers get GET /dashboard, executives GET /dashboard/me.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import DashboardPage from "@/staff/manager/DashboardPage";
import styles from "@/staff/manager/manager.module.css";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesDashboard from "@/staff/sales/SalesDashboard";
import LiveDashboard from "@/staff/sales/LiveDashboard";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

function DashboardFallback() {
  return (
    <div className={styles.pageWait} aria-busy="true">
      <div className={styles.skelWrap} aria-hidden="true">
        <div className={styles.skelRow}>
          <div className={styles.skelLine} style={{ width: "30%" }} />
          <div className={styles.skelLine} style={{ width: "20%" }} />
        </div>
      </div>
    </div>
  );
}

export default function StaffDashboardPage() {
  return (
    <StaffGate permission={STAFF_MOCK ? "leads:edit" : "leads:view"}>
      <ModeSwitch
        teams={["sales", "sm", "super"]}
        otherwise={
          STAFF_MOCK ? (
            <Suspense fallback={<DashboardFallback />}>
              <DashboardPage />
            </Suspense>
          ) : (
            <LiveDashboard />
          )
        }
      >
        <SalesDashboard />
      </ModeSwitch>
    </StaffGate>
  );
}
