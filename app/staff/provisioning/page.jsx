// Staff provisioning route. Server component: it only sets the route config and wraps the client screen.
// The backend lets SUPER_ADMIN and SALES_MANAGER open this list, so the gate is managerOnly. The job detail is a dialog
// inside the list, so there is no separate [id] route.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import ProvisioningList from "@/staff/manager/ProvisioningList";
import styles from "@/staff/manager/manager.module.css";
import ProvisioningMock from "@/staff/admin/ProvisioningMock";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

function ProvisioningFallback() {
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

export default function StaffProvisioningPage() {
  return (
    <StaffGate managerOnly>
      {STAFF_MOCK ? <ProvisioningMock /> : <Suspense fallback={<ProvisioningFallback />}>
        <ProvisioningList />
      </Suspense>}
    </StaffGate>
  );
}
