// Staff manager dashboard route. Server component: it only sets the route config and wraps the client screen.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import DashboardPage from "@/staff/manager/DashboardPage";
import styles from "@/staff/manager/manager.module.css";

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
    <StaffGate managerOnly>
      <Suspense fallback={<DashboardFallback />}>
        <DashboardPage />
      </Suspense>
    </StaffGate>
  );
}
