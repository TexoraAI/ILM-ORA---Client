// Staff catalog course detail route. Server component: it sets the route config and wraps the client screen.
// The course id comes from the route segment and is passed to CatalogCourseDetail as courseId.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import CatalogCourseDetail from "@/staff/catalog/CatalogCourseDetail";
import styles from "@/staff/manager/manager.module.css";

function CatalogDetailFallback() {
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

export default function StaffCatalogDetailPage({ params }) {
  return (
    <StaffGate>
      <Suspense fallback={<CatalogDetailFallback />}>
        <CatalogCourseDetail courseId={params.id} />
      </Suspense>
    </StaffGate>
  );
}
