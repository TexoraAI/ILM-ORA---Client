export const dynamic = "force-dynamic";

import { Suspense } from "react";
import StaffDetailPage from "@/SuperAdmin/staffadmin/StaffDetailPage";

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Loading…</p>}>
      <StaffDetailPage />
    </Suspense>
  );
}
