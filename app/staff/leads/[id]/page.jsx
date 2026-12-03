// Staff lead detail route. Server component: it sets the route config and wraps the client screen.
// Only the route segment is read inside LeadDetail (useParams); the guard needs leads:view.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffGate from "@/staff/StaffGate";
import LeadDetail from "@/staff/leads/LeadDetail";
import shared from "@/staff/leads/leads.module.css";

function LeadDetailFallback() {
  return (
    <div className={shared.pageWait} aria-busy="true">
      <div className={shared.skelWrap} aria-hidden="true">
        <div className={shared.skelRow}>
          <div className={shared.skelLine} style={{ width: "30%" }} />
          <div className={shared.skelLine} style={{ width: "20%" }} />
        </div>
      </div>
    </div>
  );
}

export default function StaffLeadDetailPage() {
  return (
    <StaffGate permission="leads:view">
      <Suspense fallback={<LeadDetailFallback />}>
        <LeadDetail />
      </Suspense>
    </StaffGate>
  );
}
