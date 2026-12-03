// Staff trainer application detail route. Server component: it sets the route config and wraps the client screen.
// The route segment is read inside ApplicationDetail (useParams); the guard needs trainer_applications:view.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import ApplicationDetail from "@/staff/trainers/ApplicationDetail";
import styles from "@/staff/trainers/trainers.module.css";

function DetailFallback() {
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

export default function StaffTrainerApplicationDetailPage() {
  return (
    <StaffGate permission="trainer_applications:view">
      <Suspense fallback={<DetailFallback />}>
        <ApplicationDetail />
      </Suspense>
    </StaffGate>
  );
}
