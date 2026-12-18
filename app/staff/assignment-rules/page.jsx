// Staff assignment rules route. Server component: it only sets the route config and wraps the client screen.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import AssignmentRules from "@/staff/manager/AssignmentRules";
import styles from "@/staff/manager/manager.module.css";
import ModeSwitch from "@/staff/sales/ModeSwitch";
import SalesShell from "@/staff/sales/SalesShell";
import RoutingInfo from "@/staff/sales/RoutingInfo";

function RulesFallback() {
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

export default function StaffAssignmentRulesPage() {
  return (
    <StaffGate managerOnly>
      <ModeSwitch
        teams={["sm", "super"]}
        otherwise={
          <Suspense fallback={<RulesFallback />}>
            <AssignmentRules />
          </Suspense>
        }
      >
        <SalesShell>
          <RoutingInfo />
          <Suspense fallback={<RulesFallback />}>
            <AssignmentRules />
          </Suspense>
        </SalesShell>
      </ModeSwitch>
    </StaffGate>
  );
}
