// Staff email templates route. Server component: it only sets the route config and wraps the client screen.
// Reading templates needs leads:view; editing and preview need leads:edit (the screen hides the edit buttons without it).
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import Templates from "@/staff/manager/Templates";
import styles from "@/staff/manager/manager.module.css";

function TemplatesFallback() {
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

export default function StaffTemplatesPage() {
  return (
    <StaffGate managerOnly permission="leads:view">
      <Suspense fallback={<TemplatesFallback />}>
        <Templates />
      </Suspense>
    </StaffGate>
  );
}
