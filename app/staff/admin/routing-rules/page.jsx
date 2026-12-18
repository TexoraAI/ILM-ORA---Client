// Super admin: Routing rules (GET /auth/sales/routing/rules). Sample mode has no such page: it keeps /staff/assignment-rules.
export const dynamic = "force-dynamic";

import StaffGate from "@/staff/StaffGate";
import { SuperOnly } from "@/staff/admin/AdminTable";
import { redirect } from "next/navigation";
import RealRouting from "@/staff/admin/RealRouting";
import { STAFF_MOCK } from "@/staff/data/mockFlag";

export default function Page() {
  if (STAFF_MOCK) redirect("/staff/assignment-rules");
  return (
    <StaffGate>
      <SuperOnly>
        <RealRouting />
      </SuperOnly>
    </StaffGate>
  );
}
