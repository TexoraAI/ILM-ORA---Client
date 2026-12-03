// Staff landing readiness route. Server component: sets route config and wraps the client screen.
// TODO 4c: restrict to catalog permission (for now every logged-in STAFF user passes; the staff layout already blocks non-staff).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import ReadinessReport from "@/staff/catalog/ReadinessReport";
import styles from "@/staff/manager/manager.module.css";

function ReadinessFallback() {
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

export default function StaffReadinessPage() {
  return (
    <StaffGate>
      <Suspense fallback={<ReadinessFallback />}>
        <ReadinessReport />
      </Suspense>
    </StaffGate>
  );
}
