// Staff leads list route. Server component: it only sets the route config and wraps the client screen.
// Next 14 needs <Suspense> around anything that calls useSearchParams (LeadsList does).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import LeadsList from "@/staff/leads/LeadsList";
import styles from "@/staff/leads/leads.module.css";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import { Leads } from "@/staff/sales/SalesLists";

function LeadsFallback() {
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

export default function StaffLeadsPage() {
  return (
    <StaffGate permission="leads:view">
      <ModeSwitch
        teams={["sales", "sm", "super"]}
        otherwise={
          <Suspense fallback={<LeadsFallback />}>
            <LeadsList />
          </Suspense>
        }
      >
        <SalesShell><Leads /></SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
