// Staff CSV import route. Server component: it only sets the route config and wraps the client screen.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import ImportPage from "@/staff/manager/ImportPage";
import styles from "@/staff/manager/manager.module.css";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import SampleImport from "@/staff/sales/SampleImport";

function ImportFallback() {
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

export default function StaffImportsPage() {
  return (
    <StaffGate managerOnly>
      <ModeSwitch
        teams={["sm", "super"]}
        otherwise={
          <Suspense fallback={<ImportFallback />}>
            <ImportPage />
          </Suspense>
        }
      >
        <SalesShell><SampleImport /></SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
