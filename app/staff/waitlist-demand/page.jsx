// Staff waitlist demand route. Server component: it only sets the route config and wraps the client screen.
// The guard needs waitlist:view.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import WaitlistDemand from "@/staff/work-demand/WaitlistDemand";
import styles from "@/staff/staff.module.css";

function DemandFallback() {
  return (
    <div className={styles.gateWait} aria-busy="true">
      <div className={styles.skelLine} style={{ width: "40%" }} />
      <div className={styles.skelLine} style={{ width: "70%" }} />
    </div>
  );
}

export default function StaffWaitlistDemandPage() {
  return (
    <StaffGate permission="waitlist:view">
      <Suspense fallback={<DemandFallback />}>
        <WaitlistDemand />
      </Suspense>
    </StaffGate>
  );
}
