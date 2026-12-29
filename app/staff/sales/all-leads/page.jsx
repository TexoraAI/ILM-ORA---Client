// Super admin only, view only. Suspense is needed around client screens that read the URL.
export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { SuperAdminOnly } from "@/staff/all-leads/common";
import AllLeadsList from "@/staff/all-leads/AllLeadsList";

export default function Page() {
  return (
    <SuperAdminOnly>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <AllLeadsList />
      </Suspense>
    </SuperAdminOnly>
  );
}
