// Super admin: Roles and control. Sample mode keeps the sample table; otherwise the real summary (GET /auth/staff/roles/summary).
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import RolesPage from "@/staff/admin/RolesPage";
import RealRoles from "@/staff/admin/RealRoles";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  return (
    <StaffGate>
      <SuperOnly>
        {STAFF_MOCK ? <RolesPage /> : <RealRoles />}
      </SuperOnly>
    </StaffGate>
  );
}
