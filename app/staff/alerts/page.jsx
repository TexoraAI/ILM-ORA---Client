// Staff alerts route. Server component: it only sets the route config and wraps the client screen.
// Next 14 needs <Suspense> around anything that calls useSearchParams (AlertsList does).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import AlertsList from "@/staff/work/AlertsList";
import styles from "@/staff/leads/leads.module.css";

function AlertsFallback() {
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

export default function StaffAlertsPage() {
  return (
    <StaffGate anyOf={["leads:view", "tasks:view"]}>
      <Suspense fallback={<AlertsFallback />}>
        <AlertsList />
      </Suspense>
    </StaffGate>
  );
}
