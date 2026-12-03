// Staff batch templates route. Server component: it only sets the route config and wraps the client screen.
// The guard needs batch_templates:view; the page itself hides the buttons the person may not use.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import BatchTemplatesPage from "@/batches/templates/BatchTemplatesPage";
import styles from "@/staff/staff.module.css";

function TemplatesFallback() {
  return (
    <div className={styles.gateWait} aria-busy="true">
      <div className={styles.skelLine} style={{ width: "40%" }} />
      <div className={styles.skelLine} style={{ width: "70%" }} />
    </div>
  );
}

export default function StaffBatchTemplatesPage() {
  return (
    <StaffGate anyOf={["batch_templates:view"]}>
      <Suspense fallback={<TemplatesFallback />}>
        <BatchTemplatesPage />
      </Suspense>
    </StaffGate>
  );
}
