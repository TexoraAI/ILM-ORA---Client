// Super admin only, view only. Suspense is needed around client screens that read the URL.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { SuperAdminOnly } from "@/staff/all-leads/common";
import AllLeadDetail from "@/staff/all-leads/AllLeadDetail";

export default function Page() {
  return (
    <SuperAdminOnly>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <AllLeadDetail />
      </Suspense>
    </SuperAdminOnly>
  );
}
