// Staff alerts route. Server component: it only sets the route config and wraps the client screen.
// Next 14 needs <Suspense> around anything that calls useSearchParams (AlertsList does).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import AlertsGate from "@/staff/work/AlertsGate";
import AlertsList from "@/staff/work/AlertsList";
import styles from "@/staff/leads/leads.module.css";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Alerts } from "@/staff/sales/SalesLists";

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
    <AlertsGate>
      <ModeSwitch
        teams={["sales"]}
        otherwise={
          <Suspense fallback={<AlertsFallback />}>
            <AlertsList />
          </Suspense>
        }
      >
        <SalesShell><Alerts /></SalesShell>
      </ModeSwitch>
    </AlertsGate>
  );
}
