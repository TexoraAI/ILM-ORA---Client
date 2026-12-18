// Super admin: Activity log (Phase F).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import ActivityPage from "@/staff/admin/ActivityPage";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        <ActivityPage />
      </SuperOnly>
    </StaffGate>
  );
}
