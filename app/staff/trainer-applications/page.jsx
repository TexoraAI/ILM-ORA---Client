// Staff trainer applications queue route. Server component: it only sets the route config and wraps the client screen.
// Next 14 needs <Suspense> around anything that calls useSearchParams (ApplicationsQueue does).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import ApplicationsQueue from "@/staff/trainers/ApplicationsQueue";
import styles from "@/staff/trainers/trainers.module.css";

function QueueFallback() {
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

export default function StaffTrainerApplicationsPage() {
  return (
    <StaffGate permission="trainer_applications:view">
      <Suspense fallback={<QueueFallback />}>
        <ApplicationsQueue />
      </Suspense>
    </StaffGate>
  );
}
